import { NTA_2026_CONSTANTS, type RawTransaction } from "@/lib/tax/nta2026";

export const EXAMPLE_NIGERIAN_ALERTS = `GTBank Credit Alert: Amt: NGN 3,410,000.00 | Desc: DEEL INC REMOTE ENGINEERING PAYOUT | Date: 2026-02-28
Kuda Credit Alert: You received ₦2,500,000 from SELF TRANSFER GREY USD WALLET on 2026-03-02
OPay Credit Alert: NGN 850,000.00 received from MUMMY ADEBAYO FAMILY UPKEEP (2026-03-15)
GTBank Credit Alert: ₦1,500,000.00 - OFFICE AJO ESUSU MARCH PAYOUT - 2026-03-22
Access Debit Alert: NGN 1,800,000.00 | Desc: ANNUAL APARTMENT RENT LEKKI PHASE 1 | 2026-04-01
OPay Debit Alert: ₦120,000.00 paid to IKEJA ELECTRIC BAND A PREPAID TOKEN 2026-04-12
Kuda Debit Alert: ₦75,000.00 - STARLINK NIGERIA HOME OFFICE SUBSCRIPTION 2026-04-18
Grey Credit Alert: You received $2,400 from US SAAS CLIENT RETAINER on 2026-05-28`;

const KNOWN_BANKS = [
  "GTBank",
  "GTB",
  "Kuda",
  "OPay",
  "Moniepoint",
  "Access",
  "Zenith",
  "UBA",
  "First Bank",
  "Grey",
  "Payoneer",
  "PalmPay",
  "Stanbic",
  "Wema",
  "ALAT",
];

function detectBank(line: string): string {
  const lower = line.toLowerCase();
  for (const bank of KNOWN_BANKS) {
    if (lower.includes(bank.toLowerCase())) {
      return bank === "GTB" ? "GTBank" : bank;
    }
  }
  return "NG Bank Alert";
}

function detectDate(line: string, fallbackIndex: number): string {
  const iso = line.match(/\b(202[4-9]-\d{2}-\d{2})\b/);
  if (iso) return iso[1];

  const dmy = line.match(/\b(\d{1,2})[\/\-](\d{1,2})[\/\-](202[4-9])\b/);
  if (dmy) {
    const [, d, m, y] = dmy;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }

  const month = String((fallbackIndex % 11) + 1).padStart(2, "0");
  return `2026-${month}-15`;
}

/**
 * Parses pasted Nigerian SMS, WhatsApp, or Email bank alerts into normalized RawTransactions.
 * Supports ₦, NGN, $, USD, £, GBP, €, EUR formats and auto-detects Credit vs. Debit.
 */
export function parseBankAlertsText(
  rawText: string,
  fxRateUsdToNgn: number = NTA_2026_CONSTANTS.DEFAULT_FX_USD_TO_NGN
): RawTransaction[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 6);

  const results: RawTransaction[] = [];

  lines.forEach((line, idx) => {
    // Match currency + amount (e.g., ₦1,500,000.00 | NGN 850,000 | $2,400 | USD 1,200)
    const match = line.match(
      /(₦|NGN|N\s?|USD|\$|GBP|£|EUR|€)\s*([0-9][0-9,]*(?:\.\d{1,2})?)/i
    );
    if (!match) return;

    const rawSym = match[1].trim().toUpperCase();
    const numeric = Number.parseFloat(match[2].replace(/,/g, ""));
    if (!Number.isFinite(numeric) || numeric <= 0) return;

    let originalCurrency: "NGN" | "USD" | "GBP" | "EUR" = "NGN";
    let originalAmount: number | undefined;
    let ngnAmount = Math.round(numeric);

    if (rawSym === "$" || rawSym === "USD") {
      originalCurrency = "USD";
      originalAmount = numeric;
      ngnAmount = Math.round(numeric * fxRateUsdToNgn);
    } else if (rawSym === "£" || rawSym === "GBP") {
      originalCurrency = "GBP";
      originalAmount = numeric;
      ngnAmount = Math.round(numeric * fxRateUsdToNgn * NTA_2026_CONSTANTS.FX_CROSS_MULTIPLIERS.GBP);
    } else if (rawSym === "€" || rawSym === "EUR") {
      originalCurrency = "EUR";
      originalAmount = numeric;
      ngnAmount = Math.round(numeric * fxRateUsdToNgn * NTA_2026_CONSTANTS.FX_CROSS_MULTIPLIERS.EUR);
    }

    const lower = line.toLowerCase();
    const isDebit =
      /\b(debit|dr\b|paid to|sent to|withdrawn|purchase|rent|token|subscription)\b/.test(
        lower
      ) && !/\b(credit|cr\b|received|payout|inflow)\b/.test(lower);

    const bank = detectBank(line);
    const date = detectDate(line, idx);

    // Extract clean narration
    const descMatch = line.match(/(?:desc|narration|from|paid to)\s*:?\s*([^|()]+?)(?:\s+on\s+\d|\s*\||$)/i);
    const cleaned = (descMatch?.[1] ?? line)
      .replace(/(₦|NGN|USD|\$|GBP|£|EUR|€)\s*[0-9][0-9,]*(?:\.\d{1,2})?/gi, "")
      .replace(/\b202[4-9]-\d{2}-\d{2}\b/g, "")
      .replace(/\b(credit|debit)\s+alert\s*:?/gi, "")
      .replace(/\bamt\s*:?/gi, "")
      .replace(/[|]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .toUpperCase();

    results.push({
      id: `alert-${idx + 1}-${Date.now()}`,
      date,
      bank,
      narration: cleaned.length >= 4 ? cleaned.slice(0, 90) : line.slice(0, 90).toUpperCase(),
      amount: ngnAmount,
      originalCurrency,
      originalAmount,
      direction: isDebit ? "debit" : "credit",
    });
  });

  return results;
}
