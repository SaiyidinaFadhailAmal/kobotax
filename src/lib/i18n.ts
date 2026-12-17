export type AppLanguage = "en" | "pidgin";

export interface UiCopy {
  nav: {
    subtitle: string;
    banksShort: string;
    banksHover: string;
    aiBtn: string;
    exportBtn: string;
    exportBtnMobile: string;
  };
  hero: {
    eyebrowDefault: string;
    eyebrowGemini: string;
    eyebrowScanning: string;
    headlineLine1: string;
    headlineAccent: string;
    subline: string;
    selectProfile: string;
    uploadLabel: string;
    uploadLoadedPrefix: string;
    sampleCsv: string;
    sampleSaved: string;
    browse: string;
    privacyNote: string;
    personaMeta: Record<
      string,
      { shortName: string; tag: string; metric: string }
    >;
  };
  verdict: {
    annualPit: string;
    annualCit: string;
    individual: string;
    company: string;
    exemptZero: string;
    effectiveSuffix: string;
    gross: string;
    chargeable: string;
    profit: string;
    rentRelief: string;
    vat: string;
    vatExempt: string;
    vatRequired: string;
    bandDistLabel: string;
    topSlice: string;
    turnoverBandLabel: string;
    shieldLabelTax: string;
    shieldLabelFlows: string;
    shieldedCountSuffix: string;
    excludedNoteSuffix: string;
    nrsRadar: string;
    ntaaFine: string;
    trapAlertPrefix: string;
    trapAlertMid: string;
    zeroTaxAlertPrefix: string;
    zeroTaxAlertSuffix: string;
    shieldAlertPrefix: string;
    shieldAlertSuffix: string;
    ctaTrap: string;
    ctaPenalty: string;
    ctaXray: string;
  };
  tabs: {
    xray: string;
    simulator: string;
    compliance: string;
  };
  ledger: {
    title: string;
    subtitle: string;
    reset: string;
    addRow: string;
    searchPlaceholder: string;
    filters: {
      all: string;
      income: string;
      shielded: string;
      expenses: string;
      relief: string;
    };
    why: string;
    hideNote: string;
    shieldBtn: string;
    shieldedBtn: string;
    emptyTitle: string;
    emptyDesc: string;
    classifyBtn: string;
  };
  simulator: {
    title: string;
    subtitle: string;
    individualPit: string;
    companyCit: string;
    rentTitle: string;
    tenant: string;
    owner: string;
    annualRent: string;
    taxSaved: string;
    grossTaxable: string;
    workDeductions: string;
    rentStatutory: string;
    chargeable: string;
    profServicesTitle: string;
    profServicesDesc: string;
    fixedAssets: string;
    citStandardHeadline: string;
    citGazetteHeadline: string;
    citSafeHeadline: string;
    citSafeDesc: string;
  };
  compliance: {
    radarTitle: string;
    reportable: string;
    nearCap: string;
    safe: string;
    inflows: string;
    outflows: string;
    ntaaTitle: string;
    zeroTaxBadge: string;
    ntaaRule: string;
    delayLabel: string;
    unpaidPenalty: string;
    craTitleIndividual: string;
    craTitleCompany: string;
    savePrefix: string;
    withoutShield: string;
    withShield: string;
    proofReminder: string;
  };
  copilot: {
    title: string;
    syncedPrefix: string;
    welcome: string;
    placeholder: string;
    thinking: string;
    askFab: string;
  };
  modal: {
    title: string;
    exportCsv: string;
    csvExported: string;
    printPdf: string;
    printReady: string;
  };
  footer: {
    builtFor: string;
    guardrail: string;
  };
}

/**
 * Pixel-locked bilingual copy: English & Nigerian Pidgin lengths are carefully matched
 * to prevent horizontal/vertical layout shift when toggling languages.
 */
export const UI_COPY: Record<AppLanguage, UiCopy> = {
  en: {
    nav: {
      subtitle: "Nigeria 2026 Tax Shield",
      banksShort: "5+ NG banks",
      banksHover: "GTB · Kuda · OPay · Grey · Moniepoint",
      aiBtn: "Ask AI",
      exportBtn: "Export Pack",
      exportBtnMobile: "Pack",
    },
    hero: {
      eyebrowDefault: "NIGERIA TAX ACT 2025 // EFFECTIVE JAN 2026",
      eyebrowGemini: "GEMINI AI + DETERMINISTIC NTA 2025",
      eyebrowScanning: "SCANNING STATEMENT // NTA 2025 ENGINE",
      headlineLine1: "Keep NRS off your",
      headlineAccent: "personal transfers.",
      subline:
        "Audit mixed Nigerian bank statements, unlock 2026 Rent Relief, and prevent ₦100k/mo late-filing fines.",
      selectProfile: "Select a Nigerian profile",
      uploadLabel: "Drop CSV, PDF, or photo",
      uploadLoadedPrefix: "Loaded:",
      sampleCsv: "Sample CSV",
      sampleSaved: "Saved",
      browse: "Upload file",
      privacyNote: "Private · Never stored",
      personaMeta: {
        "tunde-remote-dev": {
          shortName: "Tunde · Remote Dev",
          tag: "USD + Mixed Bank",
          metric: "₦5.45M shielded",
        },
        "chidinma-agency": {
          shortName: "Chidinma · Studio LLC",
          tag: "Prof. Services Trap",
          metric: "0% → 34% CIT alert",
        },
        "bello-sme": {
          shortName: "Alhaji Bello · SME",
          tag: "0% CIT · Nil Risk",
          metric: "₦100k/mo fine shield",
        },
      },
    },
    verdict: {
      annualPit: "2026 Annual PIT",
      annualCit: "2026 CIT + Dev Levy",
      individual: "Individual",
      company: "Company",
      exemptZero: "0% Exempt",
      effectiveSuffix: "eff.",
      gross: "Gross",
      chargeable: "Chargeable",
      profit: "Profit",
      rentRelief: "Rent Relief",
      vat: "VAT",
      vatExempt: "Exempt",
      vatRequired: "Required",
      bandDistLabel: "Progressive 6-Band Slice",
      topSlice: "Top slice",
      turnoverBandLabel: "Small Company Turnover Band",
      shieldLabelTax: "Total Tax Shielded",
      shieldLabelFlows: "Personal Flows Shielded",
      shieldedCountSuffix: "excluded",
      excludedNoteSuffix: "in non-taxable inflows excluded.",
      nrsRadar: "NRS Flow Radar",
      ntaaFine: "NTAA Sec. 101 Fine",
      trapAlertPrefix: "Professional Services Trap:",
      trapAlertMid: "(30% CIT + 4% Levy) applies even below ₦50M turnover.",
      zeroTaxAlertPrefix: "₦0 CIT Safe Harbor — Nil Return is still mandatory or NTAA charges",
      zeroTaxAlertSuffix: "for late filing.",
      shieldAlertPrefix: "Over-Taxation Shield excluded",
      shieldAlertSuffix: "in Ajo, family upkeep & own-account transfers.",
      ctaTrap: "Inspect Trap",
      ctaPenalty: "Penalty Shield",
      ctaXray: "Review X-Ray",
    },
    tabs: {
      xray: "Statement X-Ray",
      simulator: "2026 Simulator",
      compliance: "Compliance Shield",
    },
    ledger: {
      title: "Statement X-Ray",
      subtitle: "Click any row for audit rationale, or shield personal transfers live.",
      reset: "Reset",
      addRow: "Add Row",
      searchPlaceholder: "Search narration or bank...",
      filters: {
        all: "All",
        income: "Taxable",
        shielded: "Shielded",
        expenses: "Expenses",
        relief: "Rent & RSA",
      },
      why: "Note",
      hideNote: "Hide",
      shieldBtn: "Shield",
      shieldedBtn: "Shielded",
      emptyTitle: "No matching transactions",
      emptyDesc: "Clear your search or switch back to All.",
      classifyBtn: "Classify",
    },
    simulator: {
      title: "2026 NTA Simulator",
      subtitle: "Adjust controls — your Tax Verdict odometer recalculates live.",
      individualPit: "Individual PIT",
      companyCit: "Company CIT",
      rentTitle: "Rent Relief (20%)",
      tenant: "Tenant",
      owner: "Homeowner (₦0)",
      annualRent: "Annual Rent Paid",
      taxSaved: "PIT Saved by Rent Relief",
      grossTaxable: "Gross Taxable Income",
      workDeductions: "Deductible Work Costs",
      rentStatutory: "Rent Relief + Statutory",
      chargeable: "Net Chargeable Income",
      profServicesTitle: "Professional Services LLC?",
      profServicesDesc: "Consultancy, design, law & medical lose 0% CIT status.",
      fixedAssets: "Total Fixed Assets",
      citStandardHeadline: "30% CIT + 4% Dev Levy Triggered",
      citGazetteHeadline: "₦50M–₦100M Gazette Advisory Band",
      citSafeHeadline: "0% Small Company Safe Harbor (≤ ₦50M)",
      citSafeDesc: "0% CIT, 0% CGT, 0% Dev Levy & VAT exempt — Nil Return still mandatory.",
    },
    compliance: {
      radarTitle: "NRS Bank-Reporting Radar",
      reportable: "Above Cap",
      nearCap: "Near Cap",
      safe: "Under Cap",
      inflows: "Inflows",
      outflows: "Outflows",
      ntaaTitle: "NTAA Sec. 101 Fine",
      zeroTaxBadge: "Zero Tax ≠ Zero Filing",
      ntaaRule: "₦100k Month 1 + ₦50k/mo · Applies even when tax is ₦0.",
      delayLabel: "Filing delay",
      unpaidPenalty: "+10% unpaid tax penalty",
      craTitleIndividual: "CRA Abolished Delta",
      craTitleCompany: "Expense Proof Impact",
      savePrefix: "Save",
      withoutShield: "Without Relief & Work Costs",
      withShield: "With KoboTax Shield",
      proofReminder: "Keep tenancy receipts, Band A tokens & SaaS invoices for NRS/LIRS.",
    },
    copilot: {
      title: "KoboTax AI Copilot",
      syncedPrefix: "Synced to",
      welcome:
        "Welcome! I'm **KoboTax Copilot**, grounded in your live 2026 NTA calculation. Ask me about Grey/Deel USD tax, Rent Relief, Ajo transfers, or NTAA Section 101 fines.",
      placeholder: "Ask about NTA 2025, USD income, or fines...",
      thinking: "Analyzing your 2026 NTA figures...",
      askFab: "Ask AI",
    },
    modal: {
      title: "NRS Filing Prep Pack (2026)",
      exportCsv: "Export CSV",
      csvExported: "CSV Exported",
      printPdf: "Print / Save PDF",
      printReady: "Print Ready",
    },
    footer: {
      builtFor: "Built for Zura Hack: Beta Edition (#zurahack)",
      guardrail: "Deterministic NTA 2025 · Zero Statement Storage",
    },
  },

  pidgin: {
    nav: {
      subtitle: "Naija 2026 Tax Shield",
      banksShort: "5+ Naija banks",
      banksHover: "GTB · Kuda · OPay · Grey · Moniepoint",
      aiBtn: "Pidgin AI",
      exportBtn: "Save Pack",
      exportBtnMobile: "Pack",
    },
    hero: {
      eyebrowDefault: "NIGERIA TAX ACT 2025 // E DON START JAN 2026",
      eyebrowGemini: "GEMINI AI + 2026 NTA ENGINE",
      eyebrowScanning: "DEY SCAN STATEMENT // NTA 2025",
      headlineLine1: "No let NRS tax your",
      headlineAccent: "personal money.",
      subline:
        "Separate Ajo, family upkeep & self-transfers from real income — claim Rent Relief and dodge ₦100k/mo fine.",
      selectProfile: "Pick one Naija profile",
      uploadLabel: "Drop CSV, PDF, or photo",
      uploadLoadedPrefix: "Loaded:",
      sampleCsv: "Sample CSV",
      sampleSaved: "Saved",
      browse: "Pick file",
      privacyNote: "Private · No storage",
      personaMeta: {
        "tunde-remote-dev": {
          shortName: "Tunde · Remote Dev",
          tag: "USD + Mixed Bank",
          metric: "₦5.45M protected",
        },
        "chidinma-agency": {
          shortName: "Chidinma · Studio LLC",
          tag: "Prof. Services Trap",
          metric: "0% → 34% CIT alert",
        },
        "bello-sme": {
          shortName: "Alhaji Bello · SME",
          tag: "0% Tax · Fine Risk",
          metric: "Dodge ₦100k/mo fine",
        },
      },
    },
    verdict: {
      annualPit: "Your 2026 PIT",
      annualCit: "Your 2026 CIT",
      individual: "Individual",
      company: "Company",
      exemptZero: "0% Free",
      effectiveSuffix: "rate",
      gross: "Total In",
      chargeable: "Taxable",
      profit: "Gain",
      rentRelief: "Rent Relief",
      vat: "VAT",
      vatExempt: "Free",
      vatRequired: "Must File",
      bandDistLabel: "2026 6-Band Breakdown",
      topSlice: "Top band",
      turnoverBandLabel: "Small Business Turnover Band",
      shieldLabelTax: "Tax Money Saved",
      shieldLabelFlows: "Personal Money Saved",
      shieldedCountSuffix: "removed",
      excludedNoteSuffix: "personal transfers removed.",
      nrsRadar: "NRS Bank Radar",
      ntaaFine: "NTAA Late Fine",
      trapAlertPrefix: "Professional Services Wahala:",
      trapAlertMid: "(30% CIT + 4% Levy) still apply under ₦50M sales.",
      zeroTaxAlertPrefix: "Your tax na ₦0 — BUT file Nil Return or NRS go fine you",
      zeroTaxAlertSuffix: "under Sec. 101.",
      shieldAlertPrefix: "KoboTax don shield",
      shieldAlertSuffix: "from Ajo, Mummy upkeep & own-account transfers.",
      ctaTrap: "Check Trap",
      ctaPenalty: "Fine Shield",
      ctaXray: "Open X-Ray",
    },
    tabs: {
      xray: "Statement X-Ray",
      simulator: "2026 Calculator",
      compliance: "Fine & Radar",
    },
    ledger: {
      title: "Statement X-Ray",
      subtitle: "Tap any row to see reason, or press Shield to remove personal transfer.",
      reset: "Reset",
      addRow: "Add Row",
      searchPlaceholder: "Find GTB, Ajo, Starlink...",
      filters: {
        all: "All",
        income: "Taxable",
        shielded: "Shielded",
        expenses: "Work Spend",
        relief: "Rent & RSA",
      },
      why: "Why?",
      hideNote: "Close",
      shieldBtn: "Shield",
      shieldedBtn: "Shielded",
      emptyTitle: "No row match your search",
      emptyDesc: "Clear search or tap All to see everything.",
      classifyBtn: "Sort Am",
    },
    simulator: {
      title: "2026 NTA Calculator",
      subtitle: "Drag any slider — watch your 2026 tax bill change live for top.",
      individualPit: "Individual (PIT)",
      companyCit: "Company (CIT)",
      rentTitle: "Rent Relief (20%)",
      tenant: "Tenant",
      owner: "Landlord (₦0)",
      annualRent: "House Rent Per Year",
      taxSaved: "Tax Wey Rent Relief Save",
      grossTaxable: "Total Taxable Money",
      workDeductions: "Work Expenses Removed",
      rentStatutory: "Rent Relief + Pension",
      chargeable: "Final Taxable Amount",
      profServicesTitle: "Professional Services LLC?",
      profServicesDesc: "Consulting, design, law & clinic no dey get 0% CIT.",
      fixedAssets: "Total Fixed Assets",
      citStandardHeadline: "30% CIT + 4% Dev Levy Don Trigger",
      citGazetteHeadline: "₦50M–₦100M Gazette Check Zone",
      citSafeHeadline: "0% Small Business Safe Zone (≤ ₦50M)",
      citSafeDesc: "0% CIT, 0% CGT, 0% Dev Levy & no VAT — just file Nil Return!",
    },
    compliance: {
      radarTitle: "NRS Bank-Flow Radar",
      reportable: "Pass Cap",
      nearCap: "Near Cap",
      safe: "You Dey Safe",
      inflows: "Money Enter",
      outflows: "Money Comot",
      ntaaTitle: "NTAA Sec. 101 Fine",
      zeroTaxBadge: "₦0 Tax ≠ No Filing",
      ntaaRule: "₦100k first month + ₦50k/mo · Even if your tax na ₦0!",
      delayLabel: "If you late by",
      unpaidPenalty: "+10% unpaid tax fine",
      craTitleIndividual: "Old CRA Don Go — See Impact",
      craTitleCompany: "Work Expense Proof Impact",
      savePrefix: "Save",
      withoutShield: "Without Relief & Work Costs",
      withShield: "With KoboTax Shield",
      proofReminder: "Keep rent receipt, Band A token & SaaS invoice for NRS/LIRS.",
    },
    copilot: {
      title: "KoboTax Pidgin Copilot",
      syncedPrefix: "Dey read",
      welcome:
        "How far! I be **KoboTax Copilot**. I dey see your exact 2026 NTA numbers right now. Ask me about Grey USD money, Lekki rent relief, Ajo/Mummy transfer, or ₦100k fine!",
      placeholder: "Ask for Pidgin (Grey USD, Lekki rent)...",
      thinking: "Hold on small, I dey check your 2026 numbers...",
      askFab: "Pidgin AI",
    },
    modal: {
      title: "NRS Filing Prep Pack (2026)",
      exportCsv: "Export CSV",
      csvExported: "CSV Saved",
      printPdf: "Print / Save PDF",
      printReady: "Print Ready",
    },
    footer: {
      builtFor: "Built for Zura Hack: Beta Edition (#zurahack)",
      guardrail: "Deterministic NTA 2025 · Zero Statement Storage",
    },
  },
};
