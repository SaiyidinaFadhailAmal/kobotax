import { describe, expect, it } from "vitest";
import { generateSampleCsvContent } from "@/lib/fixtures/samplePersonas";
import { classifyStatementFallback } from "@/lib/tax/fallbackClassifier";
import { generateAuditLedgerCsv, parseStatementCsv } from "./csvParser";

describe("Nigerian Bank Statement CSV Parser & Export", () => {
  it("parses the sample Nigerian CSV cleanly including USD original amounts", () => {
    const csv = generateSampleCsvContent();
    const parsed = parseStatementCsv(csv, "tunde-statement.csv", 1550);

    expect(parsed.length).toBe(17);
    expect(parsed[0].originalCurrency).toBe("USD");
    expect(parsed[0].originalAmount).toBe(2200);
    expect(parsed[0].amount).toBe(3410000);
    expect(parsed[0].direction).toBe("credit");
  });

  it("parses standard GTBank/Access Credit & Debit split columns", () => {
    const bankCsv = [
      "Trans Date,Remarks,Debit,Credit",
      '2026-03-01,"PAYSTACK SETTLEMENT - CLIENT INV 04","","4,500,000"',
      '2026-03-02,"IKEJA ELECTRIC BAND A PREPAID","120,000",""',
      '2026-03-04,"TRNF FROM MUMMY UPKEEP","","500,000"',
    ].join("\n");

    const parsed = parseStatementCsv(bankCsv, "gtbank-q1.csv");
    expect(parsed).toHaveLength(3);
    expect(parsed[0]).toMatchObject({
      bank: "gtbank-q1",
      amount: 4_500_000,
      direction: "credit",
    });
    expect(parsed[1]).toMatchObject({
      amount: 120_000,
      direction: "debit",
    });

    const audited = classifyStatementFallback(parsed);
    expect(audited[0].category).toBe("taxable_income_ngn");
    expect(audited[1].category).toBe("deductible_business_expense");
    expect(audited[2].category).toBe("non_taxable_personal");

    const exported = generateAuditLedgerCsv(audited, 1550);
    expect(exported).toContain("NTA 2026 Category");
    expect(exported).toContain("Non-Taxable Personal");
  });
});
