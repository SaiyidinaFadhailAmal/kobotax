import Papa from "papaparse";
import {
  NTA_2026_CONSTANTS,
  TAX_CATEGORY_META,
  resolveTransactionNgnAmount,
  type AuditedTransaction,
  type CurrencyCode,
  type RawTransaction,
} from "@/lib/tax/nta2026";

function cleanNumber(val: unknown): number {
  if (typeof val === "number") return Number.isFinite(val) ? val : 0;
  if (typeof val !== "string") return 0;
  const cleaned = val.replace(/[₦$£€,\s]/g, "").replace(/\((.+)\)/, "-$1");
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

function detectCurrency(rawCurrency: string, rawAmount: string, narration: string): CurrencyCode {
  const cur = rawCurrency.trim().toUpperCase();
  if (cur === "USD" || cur === "US$" || rawAmount.includes("$")) return "USD";
  if (cur === "GBP" || rawAmount.includes("£")) return "GBP";
  if (cur === "EUR" || rawAmount.includes("€")) return "EUR";
  if (/\bUSD\b|\bDEEL\b|\bUPWORK\b/.test(narration.toUpperCase()) && cur === "USD") {
    return "USD";
  }
  return "NGN";
}

function pickField(row: Record<string, string>, candidates: string[]): string {
  const keys = Object.keys(row);
  for (const candidate of candidates) {
    const exact = keys.find((k) => k.trim().toLowerCase() === candidate);
    if (exact && row[exact] !== undefined && String(row[exact]).trim() !== "") {
      return String(row[exact]).trim();
    }
  }
  for (const candidate of candidates) {
    const partial = keys.find((k) => k.trim().toLowerCase().includes(candidate));
    if (partial && row[partial] !== undefined && String(row[partial]).trim() !== "") {
      return String(row[partial]).trim();
    }
  }
  return "";
}

/**
 * Parses Nigerian bank/fintech CSV statements (GTBank, Kuda, OPay, Moniepoint,
 * Access, Grey, Zenith, UBA, or KoboTax sample CSV) purely client-side.
 */
export function parseStatementCsv(
  csvText: string,
  sourceName = "Uploaded CSV",
  fxRateUsdToNgn: number = NTA_2026_CONSTANTS.DEFAULT_FX_USD_TO_NGN
): RawTransaction[] {
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  const rows = parsed.data || [];
  const results: RawTransaction[] = [];

  rows.forEach((row, index) => {
    const date =
      pickField(row, ["date", "trans date", "transaction date", "value date", "posting date"]) ||
      "2026-06-01";
    const narration = pickField(row, [
      "narration",
      "description",
      "remarks",
      "details",
      "particulars",
      "memo",
    ]);
    const bank =
      pickField(row, ["bank", "institution", "account", "source", "channel"]) ||
      sourceName.replace(/\.csv$/i, "");

    const creditRaw = pickField(row, ["credit", "deposit", "inflow", "money in", "cr"]);
    const debitRaw = pickField(row, ["debit", "withdrawal", "outflow", "money out", "dr"]);
    const amountRaw = pickField(row, ["amount", "value", "transaction amount"]);
    const directionRaw = pickField(row, ["direction", "type", "dr/cr", "flow"]).toLowerCase();
    const currencyRaw = pickField(row, ["currency", "curr", "ccy"]);
    const origAmountRaw = pickField(row, ["originalamount", "original amount", "fx amount"]);

    let amount = 0;
    let direction: "credit" | "debit" = "debit";

    const creditVal = Math.abs(cleanNumber(creditRaw));
    const debitVal = Math.abs(cleanNumber(debitRaw));

    if (creditVal > 0 && debitVal === 0) {
      amount = creditVal;
      direction = "credit";
    } else if (debitVal > 0 && creditVal === 0) {
      amount = debitVal;
      direction = "debit";
    } else if (amountRaw) {
      const signed = cleanNumber(amountRaw);
      amount = Math.abs(signed);
      if (
        directionRaw.includes("credit") ||
        directionRaw === "cr" ||
        directionRaw === "in" ||
        directionRaw === "inflow"
      ) {
        direction = "credit";
      } else if (
        directionRaw.includes("debit") ||
        directionRaw === "dr" ||
        directionRaw === "out" ||
        directionRaw === "outflow"
      ) {
        direction = "debit";
      } else {
        direction = signed >= 0 ? "credit" : "debit";
      }
    }

    if (!narration && amount <= 0) return;
    if (amount <= 0) return;

    const currency = detectCurrency(currencyRaw, amountRaw || creditRaw || debitRaw, narration);
    const parsedOrig = cleanNumber(origAmountRaw);
    const originalAmount =
      currency !== "NGN" ? (parsedOrig > 0 ? parsedOrig : amount) : undefined;

    const ngnAmount =
      currency !== "NGN" && parsedOrig <= 0
        ? Math.round(amount * fxRateUsdToNgn)
        : Math.round(amount);

    results.push({
      id: `csv-${index + 1}`,
      date,
      bank,
      narration: narration || `${bank} transaction #${index + 1}`,
      amount: ngnAmount,
      originalCurrency: currency,
      originalAmount,
      direction,
    });
  });

  return results;
}

/**
 * Generates a clean NRS/LIRS Filing Prep CSV ledger for export.
 */
export function generateAuditLedgerCsv(
  transactions: AuditedTransaction[],
  fxRateUsdToNgn: number
): string {
  const headers = [
    "Date",
    "Bank/Fintech",
    "Narration",
    "Direction",
    "Original Currency",
    "Original Amount",
    "NGN Amount (at FX Rate)",
    "NTA 2026 Category",
    "AI/Rule Reason",
    "Audit Flag",
    "Manually Adjusted",
  ];

  const escapeCsv = (val: string | number | boolean | null | undefined) => {
    const str = String(val ?? "");
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = transactions.map((tx) => {
    const ngn = resolveTransactionNgnAmount(tx, fxRateUsdToNgn);
    return [
      tx.date,
      tx.bank,
      tx.narration,
      tx.direction.toUpperCase(),
      tx.originalCurrency,
      tx.originalAmount ?? ngn,
      ngn,
      TAX_CATEGORY_META[tx.category].label,
      tx.reason,
      tx.flag ?? "",
      tx.userOverridden ? "YES" : "NO",
    ]
      .map(escapeCsv)
      .join(",");
  });

  return [headers.join(","), ...rows].join("\n");
}
