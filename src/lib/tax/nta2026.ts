/**
 * KoboTax (NRS Shield) — Pure Deterministic Tax Engine
 * Modeled strictly on Nigeria Tax Act (NTA) 2025 & Nigeria Tax Administration Act (NTAA) 2025
 * Effective January 1, 2026.
 *
 * ZERO LLM MATH: All tax brackets, reliefs, exemptions, penalties, and radars
 * are computed deterministically here.
 */

export type EntityType = "individual" | "company";

export type CurrencyCode = "NGN" | "USD" | "GBP" | "EUR";

export type TaxCategory =
  | "taxable_income_ngn"
  | "taxable_income_fx"
  | "non_taxable_personal"
  | "deductible_business_expense"
  | "rent_payment"
  | "statutory_deduction"
  | "personal_expense";

export interface RawTransaction {
  id: string;
  date: string;
  bank: string;
  narration: string;
  /** Transaction value in NGN (or converted NGN baseline). */
  amount: number;
  originalCurrency: CurrencyCode;
  /** Original FX amount when originalCurrency !== "NGN". */
  originalAmount?: number;
  direction: "credit" | "debit";
  expectedCategory?: TaxCategory;
}

export interface AuditedTransaction extends RawTransaction {
  category: TaxCategory;
  confidence: number;
  reason: string;
  flag: string | null;
  userOverridden?: boolean;
}

export interface PitBandDefinition {
  band: number;
  label: string;
  shortLabel: string;
  min: number;
  max: number;
  width: number;
  rate: number;
}

export const NTA_2026_CONSTANTS = {
  DEFAULT_FX_USD_TO_NGN: 1550,
  FX_CROSS_MULTIPLIERS: {
    NGN: 1,
    USD: 1,
    GBP: 1.27,
    EUR: 1.08,
  } as const,
  PIT_BANDS: [
    {
      band: 1,
      label: "₦0 – ₦800,000",
      shortLabel: "₦0–₦800k",
      min: 0,
      max: 800_000,
      width: 800_000,
      rate: 0.0,
    },
    {
      band: 2,
      label: "₦800,001 – ₦3,000,000",
      shortLabel: "₦800k–₦3M",
      min: 800_000,
      max: 3_000_000,
      width: 2_200_000,
      rate: 0.15,
    },
    {
      band: 3,
      label: "₦3,000,001 – ₦12,000,000",
      shortLabel: "₦3M–₦12M",
      min: 3_000_000,
      max: 12_000_000,
      width: 9_000_000,
      rate: 0.18,
    },
    {
      band: 4,
      label: "₦12,000,001 – ₦25,000,000",
      shortLabel: "₦12M–₦25M",
      min: 12_000_000,
      max: 25_000_000,
      width: 13_000_000,
      rate: 0.21,
    },
    {
      band: 5,
      label: "₦25,000,001 – ₦50,000,000",
      shortLabel: "₦25M–₦50M",
      min: 25_000_000,
      max: 50_000_000,
      width: 25_000_000,
      rate: 0.23,
    },
    {
      band: 6,
      label: "Above ₦50,000,000",
      shortLabel: ">₦50M",
      min: 50_000_000,
      max: Number.POSITIVE_INFINITY,
      width: Number.POSITIVE_INFINITY,
      rate: 0.25,
    },
  ] as readonly PitBandDefinition[],
  RENT_RELIEF_RATE: 0.2,
  RENT_RELIEF_CAP: 500_000,
  RENT_CAP_TRIGGER_RENT: 2_500_000,
  SMALL_COMPANY_SAFE_HARBOR_TURNOVER: 50_000_000,
  SMALL_COMPANY_UPPER_TURNOVER: 100_000_000,
  SMALL_COMPANY_FIXED_ASSETS_CAP: 250_000_000,
  VAT_EXEMPTION_THRESHOLD: 50_000_000,
  STANDARD_CIT_RATE: 0.3,
  DEVELOPMENT_LEVY_RATE: 0.04,
  NTAA_FIRST_MONTH_PENALTY: 100_000,
  NTAA_SUBSEQUENT_MONTH_PENALTY: 50_000,
  NTAA_LATE_PAYMENT_PENALTY_RATE: 0.1,
  BANK_REPORTING_INDIVIDUAL_THRESHOLD: 25_000_000,
  BANK_REPORTING_COMPANY_THRESHOLD: 100_000_000,
  SEVERANCE_EXEMPTION_CAP: 50_000_000,
  LEGAL_DISCLAIMER:
    "KoboTax (NRS Shield) is an educational tax-estimation and filing-preparation copilot modeled on the Nigeria Tax Act 2025 & Nigeria Tax Administration Act 2025 (effective January 1, 2026). It is not formal legal or accounting advice. Verify final returns via your State Internal Revenue Service / Nigeria Revenue Service (NRS) portal or a licensed CITN tax practitioner.",
} as const;

export const TAX_CATEGORY_META: Record<
  TaxCategory,
  {
    label: string;
    shortLabel: string;
    description: string;
    tone: "emerald" | "teal" | "blue" | "violet" | "amber" | "slate";
  }
> = {
  taxable_income_ngn: {
    label: "Taxable Income (NGN)",
    shortLabel: "Taxable NGN",
    description: "Nigerian salary, local client invoices, POS/business revenue",
    tone: "emerald",
  },
  taxable_income_fx: {
    label: "Taxable Income (FX)",
    shortLabel: "Taxable FX",
    description: "Worldwide USD/GBP/EUR remote pay, Deel, Upwork, Payoneer, Grey",
    tone: "teal",
  },
  non_taxable_personal: {
    label: "Non-Taxable Personal",
    shortLabel: "Excluded Personal",
    description: "Own-account transfers, family upkeep, Ajo/Esusu, loan principal",
    tone: "blue",
  },
  deductible_business_expense: {
    label: "Deductible Expense",
    shortLabel: "Work Expense",
    description: "Wholly & exclusively business costs (Starlink, Band A power, SaaS, stock)",
    tone: "violet",
  },
  rent_payment: {
    label: "Rent Payment",
    shortLabel: "Rent Relief",
    description: "Residential tenant rent eligible for 20% Rent Relief (capped at ₦500k)",
    tone: "amber",
  },
  statutory_deduction: {
    label: "Statutory Deduction",
    shortLabel: "Pension / NHF",
    description: "Pension (RSA), NHF, NHIS, or Life Assurance contributions",
    tone: "amber",
  },
  personal_expense: {
    label: "Personal Expense",
    shortLabel: "Personal Spend",
    description: "Non-deductible living costs (food, Bolt personal, groceries, leisure)",
    tone: "slate",
  },
};

function sanitizeNonNegative(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return 0;
  }
  return value;
}

/**
 * Resolves a transaction's NGN amount using the live editable USD/NGN FX rate
 * whenever the transaction carries an original foreign-currency amount.
 */
export function resolveTransactionNgnAmount(
  tx: Pick<RawTransaction, "amount" | "originalCurrency" | "originalAmount">,
  fxRateUsdToNgn: number = NTA_2026_CONSTANTS.DEFAULT_FX_USD_TO_NGN
): number {
  const safeRate =
    Number.isFinite(fxRateUsdToNgn) && fxRateUsdToNgn > 0
      ? fxRateUsdToNgn
      : NTA_2026_CONSTANTS.DEFAULT_FX_USD_TO_NGN;

  if (
    tx.originalCurrency !== "NGN" &&
    typeof tx.originalAmount === "number" &&
    Number.isFinite(tx.originalAmount) &&
    tx.originalAmount >= 0
  ) {
    const multiplier = NTA_2026_CONSTANTS.FX_CROSS_MULTIPLIERS[tx.originalCurrency] ?? 1;
    return Math.round(tx.originalAmount * safeRate * multiplier);
  }
  return Math.round(sanitizeNonNegative(tx.amount));
}

export interface RentReliefResult {
  rentRelief: number;
  isCapped: boolean;
  eligibleRent: number;
}

/**
 * NTA 2025 Rent Relief (replaces abolished CRA):
 * Tenants only: min(20% * annualRentPaid, ₦500,000).
 */
export function calculateRentRelief(
  annualRentPaid: number,
  isTenant: boolean
): RentReliefResult {
  const cleanRent = sanitizeNonNegative(annualRentPaid);
  if (!isTenant || cleanRent <= 0) {
    return { rentRelief: 0, isCapped: false, eligibleRent: 0 };
  }
  const uncapped = cleanRent * NTA_2026_CONSTANTS.RENT_RELIEF_RATE;
  const rentRelief = Math.round(Math.min(uncapped, NTA_2026_CONSTANTS.RENT_RELIEF_CAP));
  const isCapped = uncapped >= NTA_2026_CONSTANTS.RENT_RELIEF_CAP;
  return {
    rentRelief,
    isCapped,
    eligibleRent: Math.min(cleanRent, NTA_2026_CONSTANTS.RENT_CAP_TRIGGER_RENT),
  };
}

export interface PitBandBreakdown {
  band: number;
  label: string;
  shortLabel: string;
  min: number;
  max: number;
  rate: number;
  taxableInBand: number;
  taxInBand: number;
  utilizationPercent: number;
}

export interface ProgressivePitResult {
  chargeableIncome: number;
  totalTax: number;
  monthlyTax: number;
  effectiveRateOnChargeable: number;
  marginalRate: number;
  bands: PitBandBreakdown[];
}

/**
 * Pure 6-band progressive Personal Income Tax engine under NTA 2025 (Jan 1, 2026).
 */
export function calculateProgressivePIT(chargeableIncome: number): ProgressivePitResult {
  const safeChargeable = Math.round(sanitizeNonNegative(chargeableIncome));
  let remaining = safeChargeable;
  let totalTax = 0;
  let marginalRate = 0;

  const bands: PitBandBreakdown[] = NTA_2026_CONSTANTS.PIT_BANDS.map((band) => {
    const taxableInBand =
      remaining <= 0
        ? 0
        : Number.isFinite(band.width)
        ? Math.min(remaining, band.width)
        : remaining;

    remaining = Math.max(0, remaining - taxableInBand);
    const taxInBand = Math.round(taxableInBand * band.rate);
    totalTax += taxInBand;
    if (taxableInBand > 0) {
      marginalRate = band.rate;
    }

    const utilizationPercent = Number.isFinite(band.width)
      ? Math.min(100, (taxableInBand / band.width) * 100)
      : taxableInBand > 0
      ? 100
      : 0;

    return {
      band: band.band,
      label: band.label,
      shortLabel: band.shortLabel,
      min: band.min,
      max: band.max,
      rate: band.rate,
      taxableInBand,
      taxInBand,
      utilizationPercent,
    };
  });

  return {
    chargeableIncome: safeChargeable,
    totalTax,
    monthlyTax: Math.round(totalTax / 12),
    effectiveRateOnChargeable: safeChargeable > 0 ? totalTax / safeChargeable : 0,
    marginalRate,
    bands,
  };
}

export interface IndividualTaxInput {
  grossTaxableIncome: number;
  deductibleBusinessExpenses?: number;
  pensionContribution?: number;
  nhfContribution?: number;
  nhisContribution?: number;
  lifeAssurancePremium?: number;
  mortgageInterest?: number;
  isTenant?: boolean;
  annualRentPaid?: number;
}

export interface IndividualTaxResult extends ProgressivePitResult {
  grossTaxableIncome: number;
  deductibleBusinessExpenses: number;
  statutoryDeductions: number;
  totalAllowableDeductions: number;
  rentRelief: number;
  rentReliefCapped: boolean;
  effectiveRate: number;
  taxWithoutRentRelief: number;
  taxSavedByRentRelief: number;
  taxWithoutExpensesAndRent: number;
  taxSavedByExpensesAndRent: number;
  isZeroTaxExempt: boolean;
  nilReturnRequired: boolean;
}

export function calculateIndividualPIT(input: IndividualTaxInput): IndividualTaxResult {
  const grossTaxableIncome = Math.round(sanitizeNonNegative(input.grossTaxableIncome));
  const deductibleBusinessExpenses = Math.round(
    sanitizeNonNegative(input.deductibleBusinessExpenses)
  );
  const isTenant = Boolean(input.isTenant);
  const pension = Math.round(sanitizeNonNegative(input.pensionContribution));
  const nhf = Math.round(sanitizeNonNegative(input.nhfContribution));
  const nhis = Math.round(sanitizeNonNegative(input.nhisContribution));
  const lifeAssurance = Math.round(sanitizeNonNegative(input.lifeAssurancePremium));
  // Owner-occupied mortgage interest is mutually exclusive with tenant Rent Relief
  const mortgageInterest = isTenant
    ? 0
    : Math.round(sanitizeNonNegative(input.mortgageInterest));

  const statutoryDeductions = pension + nhf + nhis + lifeAssurance + mortgageInterest;
  const totalAllowableDeductions = deductibleBusinessExpenses + statutoryDeductions;

  const { rentRelief, isCapped: rentReliefCapped } = calculateRentRelief(
    sanitizeNonNegative(input.annualRentPaid),
    isTenant
  );

  const chargeableIncome = Math.max(
    0,
    grossTaxableIncome - totalAllowableDeductions - rentRelief
  );

  const pit = calculateProgressivePIT(chargeableIncome);

  const taxWithoutRentRelief = calculateProgressivePIT(
    Math.max(0, grossTaxableIncome - totalAllowableDeductions)
  ).totalTax;

  const taxWithoutExpensesAndRent = calculateProgressivePIT(
    Math.max(0, grossTaxableIncome - statutoryDeductions)
  ).totalTax;

  return {
    ...pit,
    grossTaxableIncome,
    deductibleBusinessExpenses,
    statutoryDeductions,
    totalAllowableDeductions,
    rentRelief,
    rentReliefCapped,
    effectiveRate: grossTaxableIncome > 0 ? pit.totalTax / grossTaxableIncome : 0,
    taxWithoutRentRelief,
    taxSavedByRentRelief: Math.max(0, taxWithoutRentRelief - pit.totalTax),
    taxWithoutExpensesAndRent,
    taxSavedByExpensesAndRent: Math.max(0, taxWithoutExpensesAndRent - pit.totalTax),
    isZeroTaxExempt: pit.totalTax === 0,
    nilReturnRequired: true,
  };
}

export type CompanyTaxTier =
  | "small_safe_harbor"
  | "gazette_advisory"
  | "standard_corporate";

export interface CompanyTaxInput {
  annualTurnover: number;
  deductibleExpenses?: number;
  assessableProfitOverride?: number;
  fixedAssets?: number;
  isProfessionalServices?: boolean;
}

export interface CompanyTaxResult {
  annualTurnover: number;
  deductibleExpenses: number;
  assessableProfit: number;
  fixedAssets: number;
  isProfessionalServices: boolean;
  tier: CompanyTaxTier;
  isSmallCompanyExempt: boolean;
  cgtExempt: boolean;
  devLevyExempt: boolean;
  vatExempt: boolean;
  gazetteAdvisory: boolean;
  gazetteContingentExposure: number;
  disqualifiedReasons: string[];
  citRate: number;
  devLevyRate: number;
  citAmount: number;
  developmentLevy: number;
  totalTax: number;
  monthlyTax: number;
  effectiveRate: number;
  professionalServicesTrapDelta: number;
  taxSavedByExpenses: number;
  nilReturnRequired: boolean;
}

/**
 * NTA 2025 Companies Income Tax (CIT), Development Levy (4%), and VAT Exemption engine.
 */
export function calculateCompanyCIT(input: CompanyTaxInput): CompanyTaxResult {
  const annualTurnover = Math.round(sanitizeNonNegative(input.annualTurnover));
  const deductibleExpenses = Math.round(sanitizeNonNegative(input.deductibleExpenses));
  const fixedAssets = Math.round(sanitizeNonNegative(input.fixedAssets));
  const isProfessionalServices = Boolean(input.isProfessionalServices);

  const assessableProfit =
    input.assessableProfitOverride !== undefined
      ? Math.round(sanitizeNonNegative(input.assessableProfitOverride))
      : Math.max(0, annualTurnover - deductibleExpenses);

  const disqualifiedReasons: string[] = [];
  if (isProfessionalServices) {
    disqualifiedReasons.push(
      "Professional Services Trap: Law, accounting, tech/design consultancy & specialized services are excluded from 0% Small Company CIT regardless of turnover."
    );
  }
  if (fixedAssets > NTA_2026_CONSTANTS.SMALL_COMPANY_FIXED_ASSETS_CAP) {
    disqualifiedReasons.push(
      `Total fixed assets exceed the ₦250,000,000 small-company qualification ceiling.`
    );
  }
  if (annualTurnover > NTA_2026_CONSTANTS.SMALL_COMPANY_UPPER_TURNOVER) {
    disqualifiedReasons.push(
      `Annual turnover exceeds the ₦100,000,000 upper small-company ceiling.`
    );
  }

  let tier: CompanyTaxTier;
  let isSmallCompanyExempt: boolean;
  let gazetteAdvisory = false;

  if (disqualifiedReasons.length > 0) {
    tier = "standard_corporate";
    isSmallCompanyExempt = false;
  } else if (annualTurnover <= NTA_2026_CONSTANTS.SMALL_COMPANY_SAFE_HARBOR_TURNOVER) {
    tier = "small_safe_harbor";
    isSmallCompanyExempt = true;
  } else {
    // ₦50,000,001 – ₦100,000,000: Legislative text vs. ₦50M gazette/VAT band
    tier = "gazette_advisory";
    isSmallCompanyExempt = true;
    gazetteAdvisory = true;
  }

  const citRate = isSmallCompanyExempt ? 0 : NTA_2026_CONSTANTS.STANDARD_CIT_RATE;
  const devLevyRate = isSmallCompanyExempt ? 0 : NTA_2026_CONSTANTS.DEVELOPMENT_LEVY_RATE;

  const citAmount = Math.round(assessableProfit * citRate);
  const developmentLevy = Math.round(assessableProfit * devLevyRate);
  const totalTax = citAmount + developmentLevy;

  const vatExempt =
    annualTurnover <= NTA_2026_CONSTANTS.VAT_EXEMPTION_THRESHOLD &&
    !isProfessionalServices &&
    fixedAssets <= NTA_2026_CONSTANTS.SMALL_COMPANY_FIXED_ASSETS_CAP;

  const gazetteContingentExposure = gazetteAdvisory
    ? Math.round(
        assessableProfit *
          (NTA_2026_CONSTANTS.STANDARD_CIT_RATE + NTA_2026_CONSTANTS.DEVELOPMENT_LEVY_RATE)
      )
    : 0;

  // How much extra tax is triggered strictly because Professional Services is toggled on
  const wouldQualifyWithoutProfServices =
    fixedAssets <= NTA_2026_CONSTANTS.SMALL_COMPANY_FIXED_ASSETS_CAP &&
    annualTurnover <= NTA_2026_CONSTANTS.SMALL_COMPANY_UPPER_TURNOVER;

  const professionalServicesTrapDelta =
    isProfessionalServices && wouldQualifyWithoutProfServices ? totalTax : 0;

  const taxWithoutExpenses = isSmallCompanyExempt
    ? 0
    : Math.round(
        annualTurnover *
          (NTA_2026_CONSTANTS.STANDARD_CIT_RATE + NTA_2026_CONSTANTS.DEVELOPMENT_LEVY_RATE)
      );

  return {
    annualTurnover,
    deductibleExpenses,
    assessableProfit,
    fixedAssets,
    isProfessionalServices,
    tier,
    isSmallCompanyExempt,
    cgtExempt: isSmallCompanyExempt,
    devLevyExempt: isSmallCompanyExempt,
    vatExempt,
    gazetteAdvisory,
    gazetteContingentExposure,
    disqualifiedReasons,
    citRate,
    devLevyRate,
    citAmount,
    developmentLevy,
    totalTax,
    monthlyTax: Math.round(totalTax / 12),
    effectiveRate: annualTurnover > 0 ? totalTax / annualTurnover : 0,
    professionalServicesTrapDelta,
    taxSavedByExpenses: Math.max(0, taxWithoutExpenses - totalTax),
    nilReturnRequired: true,
  };
}

export interface PenaltyResult {
  monthsLate: number;
  lateFilingFine: number;
  latePaymentFine: number;
  totalPenalty: number;
  zeroTaxStillPenalized: boolean;
}

/**
 * NTAA 2025 Section 101 Late-Filing Penalty Calculator:
 * Month 1 = ₦100,000; every additional month = +₦50,000.
 * Plus 10% late payment penalty on any unpaid tax due.
 */
export function calculateLateFilingPenalty(
  monthsLate: number,
  unpaidTax = 0
): PenaltyResult {
  const cleanMonths = Math.max(0, Math.floor(sanitizeNonNegative(monthsLate)));
  const cleanUnpaid = Math.round(sanitizeNonNegative(unpaidTax));

  const lateFilingFine =
    cleanMonths <= 0
      ? 0
      : NTA_2026_CONSTANTS.NTAA_FIRST_MONTH_PENALTY +
        (cleanMonths - 1) * NTA_2026_CONSTANTS.NTAA_SUBSEQUENT_MONTH_PENALTY;

  const latePaymentFine =
    cleanMonths > 0 && cleanUnpaid > 0
      ? Math.round(cleanUnpaid * NTA_2026_CONSTANTS.NTAA_LATE_PAYMENT_PENALTY_RATE)
      : 0;

  return {
    monthsLate: cleanMonths,
    lateFilingFine,
    latePaymentFine,
    totalPenalty: lateFilingFine + latePaymentFine,
    zeroTaxStillPenalized: cleanMonths > 0 && cleanUnpaid === 0,
  };
}

export type BankRadarStatus = "safe" | "approaching" | "exceeded";

export interface BankRadarResult {
  entityType: EntityType;
  threshold: number;
  totalInflows: number;
  totalOutflows: number;
  cumulativeFlows: number;
  percentOfThreshold: number;
  status: BankRadarStatus;
  amountRemaining: number;
}

/**
 * NRS Bank-Reporting Flow Radar:
 * Individual threshold: ₦25,000,000 | Company threshold: ₦100,000,000.
 */
export function calculateBankReportingRadar(input: {
  entityType: EntityType;
  totalInflows: number;
  totalOutflows: number;
}): BankRadarResult {
  const totalInflows = Math.round(sanitizeNonNegative(input.totalInflows));
  const totalOutflows = Math.round(sanitizeNonNegative(input.totalOutflows));
  const cumulativeFlows = totalInflows + totalOutflows;
  const threshold =
    input.entityType === "individual"
      ? NTA_2026_CONSTANTS.BANK_REPORTING_INDIVIDUAL_THRESHOLD
      : NTA_2026_CONSTANTS.BANK_REPORTING_COMPANY_THRESHOLD;

  const percentOfThreshold = threshold > 0 ? (cumulativeFlows / threshold) * 100 : 0;
  const status: BankRadarStatus =
    cumulativeFlows >= threshold
      ? "exceeded"
      : percentOfThreshold >= 70
      ? "approaching"
      : "safe";

  return {
    entityType: input.entityType,
    threshold,
    totalInflows,
    totalOutflows,
    cumulativeFlows,
    percentOfThreshold,
    status,
    amountRemaining: Math.max(0, threshold - cumulativeFlows),
  };
}

export interface TaxpayerProfile {
  name: string;
  role: string;
  location: string;
  entityType: EntityType;
  fxRateUsdToNgn: number;
  isTenant: boolean;
  annualRentPaidNgn: number;
  pensionContributionNgn: number;
  nhfContributionNgn: number;
  nhisContributionNgn?: number;
  lifeAssurancePremiumNgn?: number;
  mortgageInterestNgn?: number;
  isProfessionalServices: boolean;
  fixedAssetsNgn: number;
  assumedMonthsLate?: number;
}

export interface AuditTaxSummary {
  entityType: EntityType;
  fxRateUsdToNgn: number;
  transactionCount: number;
  taxableIncomeNgn: number;
  taxableIncomeFx: number;
  grossTaxableIncome: number;
  excludedPersonalInflows: number;
  excludedPersonalCount: number;
  deductibleBusinessExpenses: number;
  deductibleExpenseCount: number;
  detectedRentPayments: number;
  detectedStatutoryDeductions: number;
  personalExpenses: number;
  totalInflows: number;
  totalOutflows: number;
  individual: IndividualTaxResult;
  company: CompanyTaxResult;
  activeAnnualTax: number;
  activeMonthlyTax: number;
  activeEffectiveRate: number;
  /** Tax saved strictly by filtering out non_taxable_personal credits. */
  overTaxationShieldSaved: number;
  /** Combined savings from excluded personal inflows + declared deductions + rent relief. */
  totalShieldedSavings: number;
  penaltyAtSelectedMonths: PenaltyResult;
  bankRadar: BankRadarResult;
}

/**
 * Computes the complete deterministic tax summary from audited transactions + taxpayer profile.
 */
export function computeAuditTaxSummary(
  transactions: AuditedTransaction[],
  profile: TaxpayerProfile
): AuditTaxSummary {
  let taxableIncomeNgn = 0;
  let taxableIncomeFx = 0;
  let excludedPersonalInflows = 0;
  let excludedPersonalCount = 0;
  let deductibleBusinessExpenses = 0;
  let deductibleExpenseCount = 0;
  let detectedRentPayments = 0;
  let detectedStatutoryDeductions = 0;
  let personalExpenses = 0;
  let totalInflows = 0;
  let totalOutflows = 0;

  for (const tx of transactions) {
    const ngn = resolveTransactionNgnAmount(tx, profile.fxRateUsdToNgn);

    if (tx.direction === "credit") {
      totalInflows += ngn;
    } else {
      totalOutflows += ngn;
    }

    switch (tx.category) {
      case "taxable_income_ngn":
        taxableIncomeNgn += ngn;
        break;
      case "taxable_income_fx":
        taxableIncomeFx += ngn;
        break;
      case "non_taxable_personal":
        if (tx.direction === "credit") {
          excludedPersonalInflows += ngn;
          excludedPersonalCount += 1;
        }
        break;
      case "deductible_business_expense":
        deductibleBusinessExpenses += ngn;
        deductibleExpenseCount += 1;
        break;
      case "rent_payment":
        detectedRentPayments += ngn;
        break;
      case "statutory_deduction":
        detectedStatutoryDeductions += ngn;
        break;
      case "personal_expense":
        personalExpenses += ngn;
        break;
    }
  }

  const grossTaxableIncome = taxableIncomeNgn + taxableIncomeFx;

  const individual = calculateIndividualPIT({
    grossTaxableIncome,
    deductibleBusinessExpenses,
    pensionContribution: profile.pensionContributionNgn,
    nhfContribution: profile.nhfContributionNgn,
    nhisContribution: profile.nhisContributionNgn ?? 0,
    lifeAssurancePremium: profile.lifeAssurancePremiumNgn ?? 0,
    mortgageInterest: profile.mortgageInterestNgn ?? 0,
    isTenant: profile.isTenant,
    annualRentPaid: profile.annualRentPaidNgn,
  });

  const company = calculateCompanyCIT({
    annualTurnover: grossTaxableIncome,
    deductibleExpenses: deductibleBusinessExpenses,
    fixedAssets: profile.fixedAssetsNgn,
    isProfessionalServices: profile.isProfessionalServices,
  });

  // Calculate exact tax saved by filtering out non-taxable personal transfers
  let overTaxationShieldSaved = 0;
  if (excludedPersonalInflows > 0) {
    if (profile.entityType === "individual") {
      const bloated = calculateIndividualPIT({
        grossTaxableIncome: grossTaxableIncome + excludedPersonalInflows,
        deductibleBusinessExpenses,
        pensionContribution: profile.pensionContributionNgn,
        nhfContribution: profile.nhfContributionNgn,
        nhisContribution: profile.nhisContributionNgn ?? 0,
        lifeAssurancePremium: profile.lifeAssurancePremiumNgn ?? 0,
        mortgageInterest: profile.mortgageInterestNgn ?? 0,
        isTenant: profile.isTenant,
        annualRentPaid: profile.annualRentPaidNgn,
      });
      overTaxationShieldSaved = Math.max(0, bloated.totalTax - individual.totalTax);
    } else {
      const bloated = calculateCompanyCIT({
        annualTurnover: grossTaxableIncome + excludedPersonalInflows,
        deductibleExpenses: deductibleBusinessExpenses,
        fixedAssets: profile.fixedAssetsNgn,
        isProfessionalServices: profile.isProfessionalServices,
      });
      overTaxationShieldSaved = Math.max(0, bloated.totalTax - company.totalTax);
    }
  }

  const activeAnnualTax =
    profile.entityType === "individual" ? individual.totalTax : company.totalTax;
  const activeMonthlyTax =
    profile.entityType === "individual" ? individual.monthlyTax : company.monthlyTax;
  const activeEffectiveRate =
    profile.entityType === "individual"
      ? individual.effectiveRate
      : company.effectiveRate;

  const totalShieldedSavings =
    overTaxationShieldSaved +
    (profile.entityType === "individual"
      ? individual.taxSavedByExpensesAndRent
      : company.taxSavedByExpenses);

  const penaltyAtSelectedMonths = calculateLateFilingPenalty(
    profile.assumedMonthsLate ?? 3,
    activeAnnualTax
  );

  const bankRadar = calculateBankReportingRadar({
    entityType: profile.entityType,
    totalInflows,
    totalOutflows,
  });

  return {
    entityType: profile.entityType,
    fxRateUsdToNgn: profile.fxRateUsdToNgn,
    transactionCount: transactions.length,
    taxableIncomeNgn,
    taxableIncomeFx,
    grossTaxableIncome,
    excludedPersonalInflows,
    excludedPersonalCount,
    deductibleBusinessExpenses,
    deductibleExpenseCount,
    detectedRentPayments,
    detectedStatutoryDeductions,
    personalExpenses,
    totalInflows,
    totalOutflows,
    individual,
    company,
    activeAnnualTax,
    activeMonthlyTax,
    activeEffectiveRate,
    overTaxationShieldSaved,
    totalShieldedSavings,
    penaltyAtSelectedMonths,
    bankRadar,
  };
}
