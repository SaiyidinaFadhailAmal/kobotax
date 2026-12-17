import { describe, expect, it } from "vitest";
import {
  calculateBankReportingRadar,
  calculateCompanyCIT,
  calculateIndividualPIT,
  calculateLateFilingPenalty,
  calculateRentRelief,
  computeAuditTaxSummary,
  type AuditedTransaction,
} from "./nta2026";

describe("NTA 2025 / NTAA 2025 Deterministic Tax Engine (Effective Jan 1, 2026)", () => {
  it("Vector A — Low-Income Exempt Worker (≤ ₦800k pays ₦0 PIT, nil return still required)", () => {
    const res = calculateIndividualPIT({
      grossTaxableIncome: 750_000,
      deductibleBusinessExpenses: 0,
      pensionContribution: 0,
      isTenant: false,
      annualRentPaid: 0,
    });

    expect(res.chargeableIncome).toBe(750_000);
    expect(res.totalTax).toBe(0);
    expect(res.effectiveRate).toBe(0);
    expect(res.isZeroTaxExempt).toBe(true);
    expect(res.nilReturnRequired).toBe(true);
  });

  it("Vector B — Mid-Level Lagos Dev with Rent Relief + Pension", () => {
    const res = calculateIndividualPIT({
      grossTaxableIncome: 6_000_000,
      pensionContribution: 480_000,
      nhfContribution: 0,
      isTenant: true,
      annualRentPaid: 1_500_000,
    });

    expect(res.rentRelief).toBe(300_000);
    expect(res.rentReliefCapped).toBe(false);
    expect(res.chargeableIncome).toBe(5_220_000);
    expect(res.bands[0].taxInBand).toBe(0);
    expect(res.bands[1].taxInBand).toBe(330_000);
    expect(res.bands[2].taxInBand).toBe(399_600);
    expect(res.totalTax).toBe(729_600);
    expect(res.monthlyTax).toBe(60_800);
    expect(res.taxSavedByRentRelief).toBe(54_000);
  });

  it("Vector C — Remote USD Earner Hit by Rent Relief Cap (₦500k max)", () => {
    const res = calculateIndividualPIT({
      grossTaxableIncome: 24_000_000,
      deductibleBusinessExpenses: 2_500_000,
      pensionContribution: 1_000_000,
      isTenant: true,
      annualRentPaid: 4_000_000,
    });

    expect(res.rentRelief).toBe(500_000);
    expect(res.rentReliefCapped).toBe(true);
    expect(res.chargeableIncome).toBe(20_000_000);
    expect(res.bands[0].taxInBand).toBe(0);
    expect(res.bands[1].taxInBand).toBe(330_000);
    expect(res.bands[2].taxInBand).toBe(1_620_000);
    expect(res.bands[3].taxInBand).toBe(1_680_000);
    expect(res.totalTax).toBe(3_630_000);
    expect(res.monthlyTax).toBe(302_500);
  });

  it("Vector D — Small Company Safe Harbor vs. Professional Services Trap", () => {
    const exemptCo = calculateCompanyCIT({
      annualTurnover: 38_000_000,
      fixedAssets: 12_000_000,
      assessableProfitOverride: 9_000_000,
      isProfessionalServices: false,
    });

    expect(exemptCo.isSmallCompanyExempt).toBe(true);
    expect(exemptCo.tier).toBe("small_safe_harbor");
    expect(exemptCo.citAmount).toBe(0);
    expect(exemptCo.developmentLevy).toBe(0);
    expect(exemptCo.totalTax).toBe(0);
    expect(exemptCo.vatExempt).toBe(true);
    expect(exemptCo.nilReturnRequired).toBe(true);

    const nilPenalty3Mo = calculateLateFilingPenalty(3, exemptCo.totalTax);
    expect(nilPenalty3Mo.lateFilingFine).toBe(200_000);
    expect(nilPenalty3Mo.zeroTaxStillPenalized).toBe(true);

    const profCo = calculateCompanyCIT({
      annualTurnover: 38_000_000,
      fixedAssets: 12_000_000,
      assessableProfitOverride: 9_000_000,
      isProfessionalServices: true,
    });

    expect(profCo.isSmallCompanyExempt).toBe(false);
    expect(profCo.tier).toBe("standard_corporate");
    expect(profCo.citAmount).toBe(2_700_000);
    expect(profCo.developmentLevy).toBe(360_000);
    expect(profCo.totalTax).toBe(3_060_000);
    expect(profCo.professionalServicesTrapDelta).toBe(3_060_000);
  });

  it("Vector E — NTAA Section 101 Late-Filing Penalty Formula", () => {
    expect(calculateLateFilingPenalty(0).lateFilingFine).toBe(0);
    expect(calculateLateFilingPenalty(1).lateFilingFine).toBe(100_000);
    expect(calculateLateFilingPenalty(3).lateFilingFine).toBe(200_000);
    expect(calculateLateFilingPenalty(6).lateFilingFine).toBe(350_000);

    // Late payment penalty adds 10% on unpaid tax
    const withUnpaid = calculateLateFilingPenalty(1, 1_000_000);
    expect(withUnpaid.lateFilingFine).toBe(100_000);
    expect(withUnpaid.latePaymentFine).toBe(100_000);
    expect(withUnpaid.totalPenalty).toBe(200_000);
  });

  it("Handles ₦50M–₦100M Gazette Advisory Band & Fixed Assets > ₦250M", () => {
    const gazetteCo = calculateCompanyCIT({
      annualTurnover: 75_000_000,
      deductibleExpenses: 55_000_000,
      fixedAssets: 40_000_000,
      isProfessionalServices: false,
    });

    expect(gazetteCo.tier).toBe("gazette_advisory");
    expect(gazetteCo.gazetteAdvisory).toBe(true);
    expect(gazetteCo.vatExempt).toBe(false);
    expect(gazetteCo.totalTax).toBe(0);
    expect(gazetteCo.gazetteContingentExposure).toBe(6_800_000);

    const heavyAssetsCo = calculateCompanyCIT({
      annualTurnover: 35_000_000,
      deductibleExpenses: 25_000_000,
      fixedAssets: 260_000_000,
      isProfessionalServices: false,
    });

    expect(heavyAssetsCo.isSmallCompanyExempt).toBe(false);
    expect(heavyAssetsCo.totalTax).toBe(3_400_000);
  });

  it("Enforces homeowner ₦0 Rent Relief & NRS Bank-Reporting Flow Radar thresholds", () => {
    expect(calculateRentRelief(3_000_000, false).rentRelief).toBe(0);
    expect(calculateRentRelief(2_500_000, true)).toEqual({
      rentRelief: 500_000,
      isCapped: true,
      eligibleRent: 2_500_000,
    });

    const indivRadar = calculateBankReportingRadar({
      entityType: "individual",
      totalInflows: 20_000_000,
      totalOutflows: 6_000_000,
    });
    expect(indivRadar.threshold).toBe(25_000_000);
    expect(indivRadar.status).toBe("exceeded");

    const coRadar = calculateBankReportingRadar({
      entityType: "company",
      totalInflows: 44_000_000,
      totalOutflows: 31_000_000,
    });
    expect(coRadar.threshold).toBe(100_000_000);
    expect(coRadar.status).toBe("approaching");
  });

  it("Computes Over-Taxation Shield and live FX conversion across audited transactions", () => {
    const txs: AuditedTransaction[] = [
      {
        id: "fx1",
        date: "2026-01-28",
        bank: "Grey (USD)",
        narration: "DEEL PAYOUT",
        amount: 15_500_000,
        originalCurrency: "USD",
        originalAmount: 10_000,
        direction: "credit",
        category: "taxable_income_fx",
        confidence: 0.98,
        reason: "Remote USD income",
        flag: null,
      },
      {
        id: "nt1",
        date: "2026-02-04",
        bank: "GTBank",
        narration: "OFFICE AJO PAYOUT",
        amount: 2_000_000,
        originalCurrency: "NGN",
        direction: "credit",
        category: "non_taxable_personal",
        confidence: 0.95,
        reason: "Ajo thrift payout excluded",
        flag: null,
      },
    ];

    const summary = computeAuditTaxSummary(txs, {
      name: "Test User",
      role: "Dev",
      location: "Lagos",
      entityType: "individual",
      fxRateUsdToNgn: 1600,
      isTenant: true,
      annualRentPaidNgn: 2_000_000,
      pensionContributionNgn: 0,
      nhfContributionNgn: 0,
      isProfessionalServices: false,
      fixedAssetsNgn: 0,
    });

    // $10,000 * 1,600 = ₦16,000,000
    expect(summary.taxableIncomeFx).toBe(16_000_000);
    expect(summary.excludedPersonalInflows).toBe(2_000_000);
    // Chargeable = 16,000,000 - 400,000 (20% of 2M rent) = 15,600,000 (21% band)
    // Excluding ₦2,000,000 personal credit in the 21% band saves ₦420,000!
    expect(summary.overTaxationShieldSaved).toBe(420_000);
  });
});
