import type {
  AuditedTransaction,
  RawTransaction,
  TaxCategory,
} from "./nta2026";

interface ClassificationOutput {
  category: TaxCategory;
  confidence: number;
  reason: string;
  flag: string | null;
}

/**
 * Fast, deterministic Nigerian bank/fintech rule-based transaction classifier.
 * Protects users against over-taxation on OPay, Kuda, GTBank, Moniepoint,
 * Access, Grey, Deel, Payoneer, and Upwork even when Gemini API is unavailable
 * or rate-limited.
 */
export function classifyTransactionFallback(tx: RawTransaction): ClassificationOutput {
  const narration = (tx.narration || "").toUpperCase();
  const bank = (tx.bank || "").toUpperCase();
  const combined = `${bank} ${narration}`;
  const isCredit = tx.direction === "credit";

  // 1. Non-taxable personal transfers (Credits OR mixed inflows) — highest priority to shield taxpayer!
  if (
    /\b(SELF\s*TRANSFER|OWN\s*ACCOUNT|INTERNAL\s*TR(ANS)?F|FROM\s*GREY\s*USD\s*WALLET|BETWEEN\s*ACCOUNTS|PERSONAL\s*TRANSFER\s*TOP[\s-]*UP|PETTY\s*CASH|DIRECTOR\s*WORKING\s*CAPITAL|CAPITAL\s*INJECTION)\b/.test(
      narration
    )
  ) {
    return {
      category: "non_taxable_personal",
      confidence: 0.96,
      reason: "Own-account transfer or capital injection — not taxable income",
      flag: "Excluded from taxable inflows (audit defense)",
    };
  }

  if (
    /\b(AJO|ESUSU|ADASHE|THRIFT|CONTRIBUTION\s*TURN|COOP(ERATIVE)?\s*PAYOUT)\b/.test(
      narration
    )
  ) {
    return {
      category: "non_taxable_personal",
      confidence: 0.95,
      reason: "Ajo/Esusu group savings return of principal is non-taxable",
      flag: "Keep Ajo group record as audit proof",
    };
  }

  if (
    /\b(MUMMY|DADDY|MAMA|PAPA|FAMILY|UPKEEP|ALLOWANCE|POCKET\s*MONEY|GIFT|BIRTHDAY|WEDDING|BUILDING\s*CONTRIBUTION|SIBLING|BROTHER|SISTER)\b/.test(
      narration
    ) &&
    isCredit
  ) {
    return {
      category: "non_taxable_personal",
      confidence: 0.94,
      reason: "Family upkeep or personal gift excluded from taxable income",
      flag: "Excluded personal family transfer",
    };
  }

  if (
    /\b(LOAN\s*(REPAYMENT|DISBURSEMENT|REFUND|INJECTION)|BORROWED|FAIRMONEY|CARBON\s*LOAN|RENMONEY|BRANCH\s*LOAN|REIMBURSEMENT|SPLIT\s*BILL)\b/.test(
      narration
    ) &&
    isCredit
  ) {
    return {
      category: "non_taxable_personal",
      confidence: 0.93,
      reason: "Loan principal repayment or reimbursement is not taxable income",
      flag: "Keep loan transfer proof for NRS audit",
    };
  }

  // 2. Statutory deductions (Pension, NHF, NHIS, Life Assurance)
  if (
    /\b(PENSION|RSA|ARM\s*PENSION|STANBIC\s*IBTC\s*PENSION|ACCESS\s*PENSIONS|LEADWAY\s*PENSURE|NHF|NATIONAL\s*HOUSING|NHIS|LIFE\s*ASSURANCE|HEALTH\s*INSURANCE)\b/.test(
      narration
    )
  ) {
    return {
      category: "statutory_deduction",
      confidence: 0.96,
      reason: "Allowable NTA 2025 statutory deduction before PIT bands",
      flag: "Retain PFA/NHF statement for filing",
    };
  }

  // 3. Residential Rent Payment vs Commercial Shop/Studio Lease
  if (
    /\b(APARTMENT\s*RENT|HOUSE\s*RENT|LANDLORD|TENANCY|ANNUAL\s*RENT|RESIDENTIAL\s*RENT|FLAT\s*RENT|LEKKI.*RENT)\b/.test(
      narration
    ) &&
    !/\b(SHOP\s*RENT|OFFICE\s*LEASE|STUDIO\s*.*LEASE|CO[\s-]*WORKING)\b/.test(narration)
  ) {
    return {
      category: "rent_payment",
      confidence: 0.96,
      reason: "Residential tenant rent qualifies for 20% Rent Relief (max ₦500k)",
      flag: "Keep tenancy agreement & rent receipt for Rent Relief",
    };
  }

  // 4. Taxable FX Income (Remote USD/GBP/EUR payouts)
  if (
    isCredit &&
    (tx.originalCurrency !== "NGN" ||
      /\b(DEEL|UPWORK|PAYONEER|WISE|GREY|REMOTE\.COM|TOPTAL|STRIPE\s*USD|GUSTO|WIRE\s*USD|FX\s*PAYOUT|DOMICILIARY|CRYPTO\s*SETTLEMENT)\b/.test(
        combined
      ))
  ) {
    return {
      category: "taxable_income_fx",
      confidence: 0.97,
      reason: "Foreign remote/freelance income is taxable worldwide for NG residents",
      flag: "FX global income taxable — verify CBN/NFEM rate",
    };
  }

  // 5. Taxable Local NGN Income
  if (
    isCredit &&
    /\b(SALARY|PAYROLL|PAYSTACK|FLUTTERWAVE|MONIEPOINT\s*POS|POS\s*.*SETTLEMENT|SALES|CLIENT|INVOICE|RETAINER|MILESTONE|CONSULTANCY|ORDER|BULK\s*ORDERS|REVENUE|FREELANCE|CONTRACT\s*PAY)\b/.test(
      combined
    )
  ) {
    return {
      category: "taxable_income_ngn",
      confidence: 0.95,
      reason: "Nigerian business, POS sales, or client service revenue",
      flag: null,
    };
  }

  // 6. Deductible Business / Work Expenses (Debits)
  if (
    !isCredit &&
    /\b(STARLINK|FIBERONE|SPECTRANET|IKEJA\s*ELECTRIC|EKEDC|AEDC|BAND\s*A|DIESEL|INVERTER|SOLAR|GITHUB|VERCEL|CURSOR|FIGMA|ADOBE|LINEAR|AWS|OPENAI|CLOUDFLARE|NOTION|SLACK|ZOOM|MACBOOK|LAPTOP|WORKSTATION|COMPUTER\s*VILLAGE|CO[\s-]*WORKING|STUDIO.*LEASE|SHOP\s*RENT|CONTRACTOR|STAFF\s*SALARIES|DESIGNERS|WHOLESALE|RESTOCK|SUPPLIER|INVENTORY|LOGISTICS|DISPATCH|GIG\s*LOGISTICS|WORKSPACE|HOME\s*OFFICE)\b/.test(
      narration
    )
  ) {
    return {
      category: "deductible_business_expense",
      confidence: 0.94,
      reason: "Wholly & exclusively incurred Nigerian work/business operating cost",
      flag: "Keep invoice/receipt to substantiate expense deduction",
    };
  }

  // 7. Non-deductible Personal Living Expenses (Debits)
  if (
    !isCredit &&
    /\b(CHICKEN\s*REPUBLIC|KFC|DOMINOS|SHOPRITE|SPAR|BOLT|UBER|NETFLIX|SPOTIFY|DSTV|BET9JA|SPORTYBET|GROCERIES|RESTAURANT|PERSONAL|AIRTIME|CINEMA|CLUB|SUPERMARKET)\b/.test(
      narration
    )
  ) {
    return {
      category: "personal_expense",
      confidence: 0.93,
      reason: "Personal living cost — not deductible under NTA 2025",
      flag: null,
    };
  }

  // Safe default fallback based on credit/debit direction
  if (isCredit) {
    return {
      category: "taxable_income_ngn",
      confidence: 0.72,
      reason: "Unclassified credit inflow — review if personal transfer or revenue",
      flag: "Verify: flip to Non-Taxable Personal if gift/loan/self-transfer",
    };
  }

  return {
    category: "personal_expense",
    confidence: 0.7,
    reason: "Unclassified debit outflow — flip if wholly for business",
    flag: "Review if deductible business cost",
  };
}

export function classifyStatementFallback(
  transactions: RawTransaction[]
): AuditedTransaction[] {
  return transactions.map((tx) => {
    const result = classifyTransactionFallback(tx);
    return {
      ...tx,
      ...result,
    };
  });
}
