import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { classifyStatementFallback } from "@/lib/tax/fallbackClassifier";
import {
  NTA_2026_CONSTANTS,
  type AuditedTransaction,
  type CurrencyCode,
  type RawTransaction,
  type TaxCategory,
} from "@/lib/tax/nta2026";
import {
  MULTIMODAL_EXTRACTION_SYSTEM_PROMPT,
  STATEMENT_CLASSIFIER_SYSTEM_PROMPT,
} from "@/lib/prompts";

const ALLOWED_CATEGORIES = new Set<TaxCategory>([
  "taxable_income_ngn",
  "taxable_income_fx",
  "non_taxable_personal",
  "deductible_business_expense",
  "rent_payment",
  "statutory_deduction",
  "personal_expense",
]);

const DEFAULT_MODEL = process.env.GEMINI_MODEL || "gemini-4-hydrogen";

function isValidCategory(value: unknown): value is TaxCategory {
  return typeof value === "string" && ALLOWED_CATEGORIES.has(value as TaxCategory);
}

function parseJsonSafely<T>(raw: string | null | undefined): T | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    return null;
  }
}

interface GeminiClassificationItem {
  id: string;
  category: string;
  confidence?: number;
  reason?: string;
  flag?: string | null;
}

interface GeminiExtractedItem extends GeminiClassificationItem {
  date?: string;
  bank?: string;
  narration?: string;
  amount?: number;
  originalCurrency?: string;
  originalAmount?: number;
  direction?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      transactions?: RawTransaction[];
      fileData?: string;
      mimeType?: string;
      fileName?: string;
      fxRateUsdToNgn?: number;
    };

    const apiKey = process.env.GEMINI_API_KEY?.trim();

    // Mode 1: Multimodal PDF or Image bank-statement screenshot extraction
    if (body.fileData && body.mimeType) {
      if (!apiKey) {
        return NextResponse.json(
          {
            transactions: [],
            source: "deterministic-fallback",
            warning:
              "PDF/Image OCR requires GEMINI_API_KEY on the server. Upload a bank CSV statement (parsed 100% locally) or click a Nigerian persona to test immediately!",
          },
          { status: 200 }
        );
      }

      try {
        const client = new GoogleGenAI({ apiKey });
        const isPdf = body.mimeType === "application/pdf";
        const mediaBlock = isPdf
          ? {
              type: "document" as const,
              data: body.fileData,
              mime_type: "application/pdf" as const,
            }
          : {
              type: "image" as const,
              data: body.fileData,
              mime_type: body.mimeType,
            };

        const fxRate =
          typeof body.fxRateUsdToNgn === "number" && body.fxRateUsdToNgn > 0
            ? body.fxRateUsdToNgn
            : NTA_2026_CONSTANTS.DEFAULT_FX_USD_TO_NGN;

        const interaction = await client.interactions.create({
          model: DEFAULT_MODEL,
          system_instruction: MULTIMODAL_EXTRACTION_SYSTEM_PROMPT,
          input: [
            mediaBlock,
            {
              type: "text",
              text: `Extract and classify all bank transactions from "${body.fileName || "uploaded statement"}". Convert any USD amounts using reference rate ₦${fxRate}/USD while preserving originalAmount and originalCurrency.`,
            },
          ],
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                transactions: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      id: { type: "string" },
                      date: { type: "string" },
                      bank: { type: "string" },
                      narration: { type: "string" },
                      amount: { type: "number" },
                      originalCurrency: { type: "string" },
                      originalAmount: { type: "number" },
                      direction: { type: "string" },
                      category: { type: "string" },
                      confidence: { type: "number" },
                      reason: { type: "string" },
                      flag: { type: ["string", "null"] },
                    },
                    required: ["id", "date", "narration", "amount", "direction", "category", "reason"],
                  },
                },
              },
              required: ["transactions"],
            },
          },
          store: false,
        });

        const parsed = parseJsonSafely<{ transactions?: GeminiExtractedItem[] }>(
          interaction.output_text
        );

        if (!parsed?.transactions || !Array.isArray(parsed.transactions)) {
          return NextResponse.json(
            {
              transactions: [],
              source: "deterministic-fallback",
              warning:
                "Could not read transactions from that document image. Try a clearer screenshot or upload your bank CSV export.",
            },
            { status: 200 }
          );
        }

        const audited: AuditedTransaction[] = parsed.transactions
          .filter((item) => typeof item.amount === "number" && item.amount > 0)
          .map((item, idx) => {
            const currencyRaw = (item.originalCurrency || "NGN").toUpperCase();
            const originalCurrency: CurrencyCode =
              currencyRaw === "USD" || currencyRaw === "GBP" || currencyRaw === "EUR"
                ? currencyRaw
                : "NGN";

            const baseRaw: RawTransaction = {
              id: item.id || `ocr-${idx + 1}`,
              date: item.date || "2026-06-01",
              bank: item.bank || "Uploaded Statement",
              narration: item.narration || "Extracted transaction",
              amount: Math.round(Math.abs(item.amount ?? 0)),
              originalCurrency,
              originalAmount:
                originalCurrency !== "NGN" && typeof item.originalAmount === "number"
                  ? Math.abs(item.originalAmount)
                  : undefined,
              direction: item.direction?.toLowerCase() === "credit" ? "credit" : "debit",
            };

            if (isValidCategory(item.category)) {
              return {
                ...baseRaw,
                category: item.category,
                confidence:
                  typeof item.confidence === "number"
                    ? Math.min(1, Math.max(0.5, item.confidence))
                    : 0.88,
                reason: item.reason || "Extracted via Gemini multimodal audit",
                flag: item.flag ?? null,
              };
            }

            return classifyStatementFallback([baseRaw])[0];
          });

        return NextResponse.json({
          transactions: audited,
          source: "gemini",
          model: DEFAULT_MODEL,
        });
      } catch {
        return NextResponse.json(
          {
            transactions: [],
            source: "deterministic-fallback",
            warning:
              "Gemini vision OCR hit a temporary limit. Upload a CSV export (works 100% offline) or retry shortly.",
          },
          { status: 200 }
        );
      }
    }

    // Mode 2: Structured transaction array classification (CSV or Persona audit)
    const rawTransactions = Array.isArray(body.transactions) ? body.transactions : [];
    if (rawTransactions.length === 0) {
      return NextResponse.json(
        { error: "Provide at least one transaction or an uploaded statement file." },
        { status: 400 }
      );
    }

    // Always pre-compute deterministic fallback so we can merge or fail gracefully with zero 500s
    const fallbackResults = classifyStatementFallback(rawTransactions);

    if (!apiKey) {
      return NextResponse.json({
        transactions: fallbackResults,
        source: "deterministic-fallback",
        notice:
          "Classified instantly using KoboTax Nigerian fintech rules (set GEMINI_API_KEY for live Gemini AI auditing).",
      });
    }

    try {
      const client = new GoogleGenAI({ apiKey });
      const minimalInput = rawTransactions.map((tx) => ({
        id: tx.id,
        date: tx.date,
        bank: tx.bank,
        narration: tx.narration,
        amount: tx.amount,
        originalCurrency: tx.originalCurrency,
        originalAmount: tx.originalAmount,
        direction: tx.direction,
      }));

      const interaction = await client.interactions.create({
        model: DEFAULT_MODEL,
        system_instruction: STATEMENT_CLASSIFIER_SYSTEM_PROMPT,
        input: `Classify each Nigerian bank transaction below:\n${JSON.stringify(minimalInput)}`,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              transactions: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "string" },
                    category: {
                      type: "string",
                      enum: [
                        "taxable_income_ngn",
                        "taxable_income_fx",
                        "non_taxable_personal",
                        "deductible_business_expense",
                        "rent_payment",
                        "statutory_deduction",
                        "personal_expense",
                      ],
                    },
                    confidence: { type: "number" },
                    reason: { type: "string" },
                    flag: { type: ["string", "null"] },
                  },
                  required: ["id", "category", "confidence", "reason"],
                },
              },
            },
            required: ["transactions"],
          },
        },
        store: false,
      });

      const parsed = parseJsonSafely<{ transactions?: GeminiClassificationItem[] }>(
        interaction.output_text
      );

      if (!parsed?.transactions || !Array.isArray(parsed.transactions)) {
        return NextResponse.json({
          transactions: fallbackResults,
          source: "deterministic-fallback",
          notice: "Used KoboTax deterministic Nigerian rules after unparseable AI response.",
        });
      }

      const byId = new Map<string, GeminiClassificationItem>();
      for (const item of parsed.transactions) {
        if (item?.id) byId.set(item.id, item);
      }

      const merged: AuditedTransaction[] = rawTransactions.map((raw, i) => {
        const ai = byId.get(raw.id);
        const fb = fallbackResults[i];
        if (!ai || !isValidCategory(ai.category)) {
          return fb;
        }
        return {
          ...raw,
          category: ai.category,
          confidence:
            typeof ai.confidence === "number"
              ? Math.min(1, Math.max(0.5, ai.confidence))
              : fb.confidence,
          reason: ai.reason?.trim() || fb.reason,
          flag: ai.flag ?? null,
        };
      });

      return NextResponse.json({
        transactions: merged,
        source: "gemini",
        model: DEFAULT_MODEL,
      });
    } catch {
      return NextResponse.json({
        transactions: fallbackResults,
        source: "deterministic-fallback",
        notice:
          "Switched gracefully to KoboTax deterministic Nigerian rules (Gemini API unavailable or rate-limited).",
      });
    }
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload for statement audit." },
      { status: 400 }
    );
  }
}
