import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { formatNaira, formatPercent } from "@/lib/format";
import { buildCopilotSystemPrompt } from "@/lib/prompts";
import type { AuditTaxSummary, TaxpayerProfile } from "@/lib/tax/nta2026";

const DEFAULT_MODEL = process.env.GEMINI_MODEL || "gemini-4-hydrogen";

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

/**
 * Grounded deterministic Nigerian English & Pidgin advisor fallback.
 * Always cites the user's EXACT live computed numbers so the Copilot never fails
 * even when GEMINI_API_KEY is unset or rate-limited during hackathon judging.
 */
function buildGroundedFallbackReply(
  question: string,
  language: "en" | "pidgin",
  profile: TaxpayerProfile,
  summary: AuditTaxSummary
): string {
  const q = question.toLowerCase();
  const isPidgin = language === "pidgin";

  const taxBill = formatNaira(summary.activeAnnualTax);
  const monthlyTax = formatNaira(summary.activeMonthlyTax);
  const gross = formatNaira(summary.grossTaxableIncome);
  const excluded = formatNaira(summary.excludedPersonalInflows);
  const shielded = formatNaira(summary.overTaxationShieldSaved);
  const rentRelief = formatNaira(summary.individual.rentRelief);
  const rentPaid = formatNaira(profile.annualRentPaidNgn);
  const rentSaved = formatNaira(summary.individual.taxSavedByRentRelief);
  const penalty1Mo = formatNaira(100_000);
  const penaltySelected = formatNaira(summary.penaltyAtSelectedMonths.lateFilingFine);
  const radarFlow = formatNaira(summary.bankRadar.cumulativeFlows);
  const radarThreshold = formatNaira(summary.bankRadar.threshold);

  // 1. USD / Foreign / Grey / Deel / Upwork question
  if (/\b(usd|dollar|grey|deel|upwork|payoneer|fx|foreign|remote|abroad)\b/.test(q)) {
    if (isPidgin) {
      return [
        `No panic ${profile.name.split(" ")[0]}, see how e be for 2026 NTA:`,
        `• Yes, once you be Nigerian tax resident, USD/FX money from Grey, Deel, or Upwork join your taxable income — your FX income now na **${formatNaira(summary.taxableIncomeFx)}** (at ₦${profile.fxRateUsdToNgn.toLocaleString("en-NG")}/$).`,
        `• Good news: KoboTax don remove **${formatNaira(summary.deductibleBusinessExpenses)}** work costs (Starlink, Band A light, tools) plus **${excluded}** personal transfers — saving you **${shielded}** in fake tax!`,
        `• Your estimated 2026 tax bill na **${taxBill}** (${monthlyTax}/month, effective rate ${formatPercent(summary.activeEffectiveRate)}).`,
        `**Next step:** Export your NRS Filing Prep Pack and keep your Deel/Grey statements + expense receipts ready. Confirm final filing on the NRS/SIRS portal or with a CITN practitioner.`,
      ].join("\n");
    }
    return [
      `Under the 2026 Nigeria Tax Act (NTA 2025), Nigerian tax residents are taxed on **worldwide income** — including USD payouts via Grey, Deel, Payoneer, or Upwork.`,
      `• Your detected FX taxable income is **${formatNaira(summary.taxableIncomeFx)}** (at ₦${profile.fxRateUsdToNgn.toLocaleString("en-NG")}/USD).`,
      `• After subtracting **${formatNaira(summary.deductibleBusinessExpenses)}** in deductible work costs and excluding **${excluded}** in non-taxable personal transfers, your estimated annual tax is **${taxBill}** (${monthlyTax}/mo).`,
      `**Next step:** Keep invoices and FX inflow statements handy, and verify final filing via your State IRS / NRS portal or a licensed CITN practitioner.`,
    ].join("\n");
  }

  // 2. Small Company / ₦0 tax / ₦100k fine / nil return / Professional Services
  if (
    /\b(100k|fine|penalty|nil|zero|0%|small company|cit|professional|studio|agency|section 101)\b/.test(
      q
    )
  ) {
    if (isPidgin) {
      const trapNote = profile.isProfessionalServices
        ? `• **Watch out:** Because your company dey under **Professional Services**, NTA 2025 comot am from 0% CIT — your estimated CIT + 4% Dev Levy na **${formatNaira(summary.company.totalTax)}**!`
        : `• Even if your small company tax na **${formatNaira(summary.company.totalTax)}** (0% CIT safe harbor under ₦50M turnover), **"Zero Tax ≠ Zero Filing"** o!`;
      return [
        `Abeg take this one serious — **NTAA 2025 Section 101** no dey joke:`,
        trapNote,
        `• If you no file annual return on time, fine na **${penalty1Mo}** for first month + **₦50,000** every extra month (${summary.penaltyAtSelectedMonths.monthsLate} months late = **${penaltySelected}**!).`,
        `• Your bank flow radar dey **${radarFlow} / ${radarThreshold}** (${summary.bankRadar.percentOfThreshold.toFixed(0)}%).`,
        `**Next step:** Download your NRS Filing Prep Pack and file your return (or Nil Return) before deadline. Confirm final submission on NRS portal or with a CITN practitioner.`,
      ].join("\n");
    }
    return [
      `Under **NTAA 2025 Section 101**, **Zero Tax does NOT mean Zero Filing**:`,
      profile.isProfessionalServices
        ? `• Note that **Professional Services** companies are excluded from 0% Small Company CIT — your current estimate is **${formatNaira(summary.company.totalTax)}** (30% CIT + 4% Development Levy).`
        : `• Even with **${formatNaira(summary.company.totalTax)}** CIT owed under the ₦50M small-company safe harbor, filing an annual Nil Return is mandatory.`,
      `• Missing the filing deadline triggers **${penalty1Mo}** for Month 1 + **₦50,000/month** thereafter (**${penaltySelected}** at ${summary.penaltyAtSelectedMonths.monthsLate} months late).`,
      `**Next step:** Export your Filing Prep Pack and confirm your TIN & filing schedule on the NRS portal or with a CITN practitioner.`,
    ].join("\n");
  }

  // 3. Rent Relief / CRA / Lekki Rent
  if (/\b(rent|lekki|cra|landlord|tenant|house|relief)\b/.test(q)) {
    if (isPidgin) {
      return [
        `See how **2026 Rent Relief** take work (since NTA 2025 don cancel old CRA):`,
        `• Formula na **20% of your annual rent, capped at ₦500,000** (only for tenants wey get receipt/tenancy agreement).`,
        `• On your current annual rent of **${rentPaid}**, your Rent Relief na **${rentRelief}**${summary.individual.rentReliefCapped ? " (hit the ₦500k cap!)" : ""}, which directly cut your PIT by **${rentSaved}**!`,
        `• Your current PIT estimate after Rent Relief + deductions na **${taxBill}** (${monthlyTax}/month).`,
        `**Next step:** Keep your landlord transfer receipt and tenancy agreement inside your NRS Filing Prep Pack, and confirm final filing with LIRS/SIRS or a CITN advisor.`,
      ].join("\n");
    }
    return [
      `Effective January 1, 2026, the old CRA is **abolished** and replaced by **Rent Relief** for tenants:`,
      `• Formula: **20% of annual rent paid, capped at ₦500,000** (cap hits at ₦2.5M annual rent).`,
      `• Based on your **${rentPaid}** rent, your Rent Relief is **${rentRelief}**, reducing your annual PIT by **${rentSaved}** (to **${taxBill}** total).`,
      `• Rent Relief is not automatic — you must declare it with proof.`,
      `**Next step:** Attach your tenancy agreement and transfer receipts when filing via your State IRS / NRS portal or CITN practitioner.`,
    ].join("\n");
  }

  // 4. Mama / Family upkeep / Ajo / Mixed personal transfers
  if (/\b(mama|mummy|family|upkeep|ajo|esusu|transfer|friend|loan|gift|personal)\b/.test(q)) {
    if (isPidgin) {
      return [
        `No worry at all — **money from Mummy, family upkeep, Ajo/Esusu principal, self-transfers, or loan payback NO be taxable income!**`,
        `• Inside your audited statement, KoboTax already catch **${summary.excludedPersonalCount} personal transfers** totaling **${excluded}** and comot dem from your taxable income (**${gross}**).`,
        `• That alone shield you from **${shielded}** in mistaken tax!`,
        `• Because your total bank flow na **${radarFlow}** vs **${radarThreshold}** NRS radar, always label family transfers clearly and separate personal & work accounts.`,
        `**Next step:** Download the Excluded Transfers Audit Log in your Filing Prep Pack and verify final filing with a CITN practitioner.`,
      ].join("\n");
    }
    return [
      `Family upkeep, personal gifts, own-account transfers, loan principal repayments, and Ajo/Esusu thrift principal payouts are **NOT taxable income** under NTA 2025.`,
      `• KoboTax excluded **${summary.excludedPersonalCount} personal transfer(s)** totaling **${excluded}** from your **${gross}** taxable income.`,
      `• That shields you from **${shielded}** in mistaken over-assessment.`,
      `• With **${radarFlow}** in cumulative bank flows vs. the **${radarThreshold}** NRS radar threshold, keep clean narrations and separate accounts.`,
      `**Next step:** Export the Excluded Transfers Audit Defense Log in your Filing Prep Pack and confirm with your SIRS/NRS portal or a CITN practitioner.`,
    ].join("\n");
  }

  // Default grounded summary
  if (isPidgin) {
    return [
      `Here na your exact 2026 NTA summary for **${profile.name}** (${profile.entityType === "individual" ? "Individual PIT" : "Company CIT"}):`,
      `• Taxable income: **${gross}** | Deductible work costs: **${formatNaira(summary.deductibleBusinessExpenses)}**`,
      `• Personal transfers shielded: **${excluded}** (saved you **${shielded}** in fake tax!)`,
      `• Estimated 2026 tax bill: **${taxBill}** (${monthlyTax}/month) — and remember **Zero Tax ≠ Zero Filing** (NTAA Section 101 fine starts at **${penalty1Mo}**).`,
      `**Next step:** Click **Export Filing Pack** to grab your PDF summary & CSV ledger, and verify final submission on NRS/SIRS portal or with a CITN advisor.`,
    ].join("\n");
  }

  return [
    `Here is your live 2026 NTA summary for **${profile.name}** (${profile.entityType === "individual" ? "Individual PIT" : "Company CIT"}):`,
    `• Gross taxable income: **${gross}** | Deductible expenses: **${formatNaira(summary.deductibleBusinessExpenses)}**`,
    `• Non-taxable personal transfers shielded: **${excluded}** (avoiding **${shielded}** in mistaken tax)`,
    `• Estimated annual tax: **${taxBill}** (${monthlyTax}/mo, ${formatPercent(summary.activeEffectiveRate)} effective rate) | NRS Flow Radar: **${summary.bankRadar.percentOfThreshold.toFixed(0)}%**`,
    `**Next step:** Export your NRS Filing Prep Pack and confirm final returns via your SIRS/NRS portal or a licensed CITN tax practitioner.`,
  ].join("\n");
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      message?: string;
      language?: "en" | "pidgin";
      history?: ChatTurn[];
      profile?: TaxpayerProfile;
      summary?: AuditTaxSummary;
    };

    const message = body.message?.trim();
    const language: "en" | "pidgin" = body.language === "pidgin" ? "pidgin" : "en";

    if (!message || !body.profile || !body.summary) {
      return NextResponse.json(
        { error: "Missing message, taxpayer profile, or live tax summary." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      return NextResponse.json({
        reply: buildGroundedFallbackReply(message, language, body.profile, body.summary),
        source: "deterministic-fallback",
      });
    }

    try {
      const client = new GoogleGenAI({ apiKey });
      const systemPrompt = buildCopilotSystemPrompt(language, body.profile, body.summary);

      const recentHistory = Array.isArray(body.history)
        ? body.history
            .slice(-6)
            .map((h) => `${h.role === "user" ? "User" : "KoboTax"}: ${h.content}`)
            .join("\n")
        : "";

      const fullInput = recentHistory
        ? `Previous conversation:\n${recentHistory}\n\nCurrent User Question: ${message}`
        : message;

      const interaction = await client.interactions.create({
        model: DEFAULT_MODEL,
        system_instruction: systemPrompt,
        input: fullInput,
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        return NextResponse.json({
          reply: buildGroundedFallbackReply(message, language, body.profile, body.summary),
          source: "deterministic-fallback",
        });
      }

      return NextResponse.json({
        reply,
        source: "gemini",
        model: DEFAULT_MODEL,
      });
    } catch {
      return NextResponse.json({
        reply: buildGroundedFallbackReply(message, language, body.profile, body.summary),
        source: "deterministic-fallback",
      });
    }
  } catch {
    return NextResponse.json(
      { error: "Unable to process Copilot request." },
      { status: 400 }
    );
  }
}
