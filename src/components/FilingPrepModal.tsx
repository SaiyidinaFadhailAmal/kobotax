"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  CheckSquare,
  Download,
  FileCheck2,
  Printer,
  X,
} from "lucide-react";
import { KoboTaxLogo } from "@/components/KoboTaxLogo";
import { CheckmarkDraw } from "@/components/motion/CheckmarkDraw";
import { generateAuditLedgerCsv } from "@/lib/csvParser";
import { formatNaira, formatPercent } from "@/lib/format";
import { UI_COPY, type AppLanguage } from "@/lib/i18n";
import {
  NTA_2026_CONSTANTS,
  resolveTransactionNgnAmount,
  type AuditedTransaction,
  type AuditTaxSummary,
  type TaxpayerProfile,
} from "@/lib/tax/nta2026";

interface FilingPrepModalProps {
  open: boolean;
  onClose: () => void;
  language: AppLanguage;
  profile: TaxpayerProfile;
  summary: AuditTaxSummary;
  transactions: AuditedTransaction[];
  onExportSuccess?: (kind: "csv" | "pdf") => void;
}

export function FilingPrepModal({
  open,
  onClose,
  language,
  profile,
  summary,
  transactions,
  onExportSuccess,
}: FilingPrepModalProps) {
  const t = UI_COPY[language].modal;
  const [csvConfirmed, setCsvConfirmed] = useState(false);
  const [pdfConfirmed, setPdfConfirmed] = useState(false);

  const excludedTxs = transactions.filter(
    (tx) => tx.category === "non_taxable_personal" && tx.direction === "credit"
  );
  const expenseTxs = transactions.filter(
    (tx) => tx.category === "deductible_business_expense"
  );

  const handleExportCsv = () => {
    const csv = generateAuditLedgerCsv(transactions, profile.fxRateUsdToNgn);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = profile.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    a.href = url;
    a.download = `kobotax-nrs-filing-ledger-${slug}-2026.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setCsvConfirmed(true);
    onExportSuccess?.("csv");
    window.setTimeout(() => setCsvConfirmed(false), 1800);
  };

  const handlePrintPdf = () => {
    setPdfConfirmed(true);
    onExportSuccess?.("pdf");
    window.print();
    window.setTimeout(() => setPdfConfirmed(false), 1800);
  };

  /**
   * Theme-aware on screen (Light in Light Mode, Dark in Dark Mode),
   * clean black-on-white vector sheet when printed via @media print.
   */
  const renderReportContent = (forcePrintLight: boolean) => {
    const surfaceBg = forcePrintLight ? "bg-white text-[#202216]" : "text-[var(--ink-primary)]";
    const subtleBg = forcePrintLight
      ? "border-[#D9CFB8] bg-[#F7F3E9]"
      : "border-[var(--border-hairline)] bg-[var(--bg-elevated)]";
    const brandAccent = forcePrintLight ? "text-[#4F5330]" : "text-[var(--brand)]";
    const brandBorder = forcePrintLight ? "border-[#4F5330]" : "border-[var(--brand)]";
    const mutedText = forcePrintLight ? "text-[#4C4F3C]" : "text-[var(--ink-secondary)]";
    const dividerBorder = forcePrintLight ? "border-[#D9CFB8]" : "border-[var(--border-hairline)]";

    return (
      <div className={`space-y-6 ${surfaceBg}`}>
        {/* Report Header */}
        <div
          className={`flex flex-col justify-between gap-3 border-b-2 ${brandBorder} pb-4 sm:flex-row sm:items-end`}
        >
          <div>
            <div className={`flex items-center gap-2 ${brandAccent}`}>
              <KoboTaxLogo size={24} />
              <span className="text-xs font-extrabold tracking-wider uppercase">
                KoboTax · NRS Filing Prep Pack (2026)
              </span>
            </div>
            <h3 className="mt-1.5 text-xl font-extrabold tracking-tight">{profile.name}</h3>
            <p className={`text-xs ${mutedText}`}>
              {profile.role} · {profile.location}
            </p>
          </div>

          <div className={`text-left text-xs sm:text-right ${mutedText}`}>
            <p className="font-semibold">
              Regime:{" "}
              <strong className={forcePrintLight ? "text-[#0E1A14]" : "text-[var(--ink-primary)]"}>
                {profile.entityType === "individual"
                  ? "Individual / Freelancer (PIT)"
                  : "Registered Company (CIT)"}
              </strong>
            </p>
            <p className="font-num">
              FX: ₦{profile.fxRateUsdToNgn.toLocaleString("en-NG")} / USD
            </p>
            <p className="font-num">Assessment Year: 2026</p>
          </div>
        </div>

        {/* Section 1: Summary Ruled Strip (Zero Dark Box in Light Mode!) */}
        <div className="print-break-avoid">
          <h4 className={`mb-2.5 text-xs font-extrabold tracking-wider uppercase ${brandAccent}`}>
            1. Deterministic 2026 NTA Summary
          </h4>
          <div
            className={`grid grid-cols-2 divide-x divide-y overflow-hidden rounded-lg border sm:grid-cols-4 sm:divide-y-0 ${dividerBorder} ${
              forcePrintLight ? "divide-[#E2E4DC]" : "divide-[var(--border-hairline)]"
            }`}
          >
            <div className="p-3.5">
              <p className={`text-[11px] font-semibold ${mutedText}`}>Gross Taxable</p>
              <p className="font-num mt-1 text-base font-extrabold">
                {formatNaira(summary.grossTaxableIncome)}
              </p>
            </div>
            <div className="p-3.5">
              <p className={`text-[11px] font-semibold ${mutedText}`}>Work Deductions</p>
              <p className="font-num mt-1 text-base font-extrabold">
                {formatNaira(summary.deductibleBusinessExpenses)}
              </p>
            </div>
            <div className="p-3.5">
              <p className={`text-[11px] font-semibold ${brandAccent}`}>Excluded Personal</p>
              <p className={`font-num mt-1 text-base font-extrabold ${brandAccent}`}>
                {formatNaira(summary.excludedPersonalInflows)}
              </p>
            </div>
            <div
              className={`p-3.5 ${
                forcePrintLight
                  ? "bg-[#E2E0CF] text-[#4F5330]"
                  : "bg-[var(--brand-soft)] text-[var(--brand)]"
              }`}
            >
              <p className="text-[11px] font-bold">Annual Tax Due</p>
              <p className="font-num mt-1 text-base font-extrabold">
                {formatNaira(summary.activeAnnualTax)}
              </p>
              <p className="font-num text-[10px] opacity-85">
                {formatPercent(summary.activeEffectiveRate)} eff.
              </p>
            </div>
          </div>
        </div>

        {/* Section 2: Excluded Transfers */}
        <div className="print-break-avoid">
          <h4 className={`mb-2 text-xs font-extrabold tracking-wider uppercase ${brandAccent}`}>
            2. Excluded Non-Taxable Transfers (Audit Defense)
          </h4>
          {excludedTxs.length > 0 ? (
            <div className={`overflow-hidden rounded-lg border ${dividerBorder}`}>
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr
                    className={`border-b text-[10px] font-bold uppercase ${subtleBg} ${mutedText}`}
                  >
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Bank</th>
                    <th className="px-3 py-2">Narration &amp; Basis</th>
                    <th className="px-3 py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody
                  className={
                    forcePrintLight
                      ? "divide-y divide-[#E2E4DC]"
                      : "divide-y divide-[var(--border-hairline)]"
                  }
                >
                  {excludedTxs.map((tx) => (
                    <tr key={tx.id}>
                      <td className="font-num whitespace-nowrap px-3 py-2">{tx.date}</td>
                      <td className="whitespace-nowrap px-3 py-2 font-medium">{tx.bank}</td>
                      <td className="px-3 py-2">
                        <div className="font-semibold">{tx.narration}</div>
                        <div className={`text-[11px] ${mutedText}`}>{tx.reason}</div>
                      </td>
                      <td
                        className={`font-num whitespace-nowrap px-3 py-2 text-right font-bold ${brandAccent}`}
                      >
                        {formatNaira(resolveTransactionNgnAmount(tx, profile.fxRateUsdToNgn))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className={`rounded-lg border p-3 text-xs ${subtleBg} ${mutedText}`}>
              No personal inflows excluded.
            </p>
          )}
        </div>

        {/* Section 3: Work Expenses */}
        <div className="print-break-avoid">
          <h4 className={`mb-2 text-xs font-extrabold tracking-wider uppercase ${mutedText}`}>
            3. Verified Deductible Work / Business Expenses
          </h4>
          {expenseTxs.length > 0 ? (
            <div className={`overflow-hidden rounded-lg border ${dividerBorder}`}>
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr
                    className={`border-b text-[10px] font-bold uppercase ${subtleBg} ${mutedText}`}
                  >
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Bank</th>
                    <th className="px-3 py-2">Description</th>
                    <th className="px-3 py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody
                  className={
                    forcePrintLight
                      ? "divide-y divide-[#E2E4DC]"
                      : "divide-y divide-[var(--border-hairline)]"
                  }
                >
                  {expenseTxs.map((tx) => (
                    <tr key={tx.id}>
                      <td className="font-num whitespace-nowrap px-3 py-2">{tx.date}</td>
                      <td className="whitespace-nowrap px-3 py-2 font-medium">{tx.bank}</td>
                      <td className="px-3 py-2 font-semibold">{tx.narration}</td>
                      <td className="font-num whitespace-nowrap px-3 py-2 text-right font-bold">
                        {formatNaira(resolveTransactionNgnAmount(tx, profile.fxRateUsdToNgn))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className={`rounded-lg border p-3 text-xs ${subtleBg} ${mutedText}`}>
              No deductible business expenses recorded.
            </p>
          )}
        </div>

        {/* Section 4: Checklist */}
        <div className="print-break-avoid grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className={`rounded-lg border p-4 ${subtleBg}`}>
            <h4 className={`flex items-center gap-1.5 text-xs font-extrabold uppercase ${brandAccent}`}>
              <CheckSquare className="h-4 w-4" />
              4. Proof Checklist
            </h4>
            <ul className={`mt-2 space-y-1.5 text-xs ${mutedText}`}>
              <li>☐ Verify TIN / LIRS Payer ID or NRS TaxPro Max account.</li>
              {profile.entityType === "individual" ? (
                <>
                  <li>
                    ☐ Tenancy agreement + transfer receipts for{" "}
                    <strong>{formatNaira(summary.individual.rentRelief)}</strong> Rent Relief.
                  </li>
                  <li>☐ Pension RSA statement &amp; foreign payout receipts.</li>
                </>
              ) : (
                <>
                  <li>
                    ☐ Turnover ({formatNaira(summary.company.annualTurnover)}) &amp; Fixed Assets
                    schedule.
                  </li>
                  <li>☐ File mandatory annual return (even if ₦0 CIT).</li>
                </>
              )}
            </ul>
          </div>

          <div className={`rounded-lg border p-4 ${subtleBg}`}>
            <h4 className="flex items-center gap-1.5 text-xs font-extrabold uppercase">
              <FileCheck2 className={`h-4 w-4 ${brandAccent}`} />
              5. NRS / SIRS Filing Steps
            </h4>
            <ol className={`mt-2 list-decimal space-y-1.5 pl-4 text-xs ${mutedText}`}>
              <li>Sign in to your State IRS portal or NRS TaxPro Max.</li>
              <li>Attach your Excluded Transfers Log to prevent over-assessment.</li>
              <li>Submit on time to avoid ₦100,000+ NTAA Sec. 101 fines &amp; get e-TCC.</li>
            </ol>
          </div>
        </div>

        <div
          className={`print-break-avoid rounded-lg border p-3.5 text-[11px] leading-relaxed ${
            forcePrintLight
              ? "border-[#EFC2AD] bg-[#FDF0EA] text-[#9A3412]"
              : "border-[var(--alert-border)] bg-[var(--alert-soft)] text-[var(--alert)]"
          }`}
        >
          <strong>Disclaimer:</strong> {NTA_2026_CONSTANTS.LEGAL_DISCLAIMER}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Dedicated crisp black-on-white A4 print copy */}
      <div className="print-only-sheet hidden">{renderReportContent(true)}</div>

      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="NRS Filing Prep Pack"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 backdrop-blur-xs sm:p-6"
            onClick={onClose}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ type: "spring", stiffness: 360, damping: 32 }}
              className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Theme-Consistent Modal Toolbar (Zero Dark Button in Light Mode!) */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="h-4 w-4 text-[var(--brand)]" />
                  <h2 className="text-sm font-extrabold text-[var(--ink-primary)] sm:text-base">
                    {t.title}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={handleExportCsv}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-bold text-[var(--ink-primary)] transition hover:border-[var(--brand)] hover:text-[var(--brand)]"
                  >
                    {csvConfirmed ? (
                      <>
                        <CheckmarkDraw size={15} className="text-[var(--brand)]" />
                        <span>{t.csvExported}</span>
                      </>
                    ) : (
                      <>
                        <Download className="h-3.5 w-3.5" />
                        <span>{t.exportCsv}</span>
                      </>
                    )}
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={handlePrintPdf}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--brand)] px-4 text-xs font-bold text-[var(--on-brand)] transition hover:bg-[var(--brand-hover)]"
                  >
                    {pdfConfirmed ? (
                      <>
                        <CheckmarkDraw size={15} className="text-[var(--on-brand)]" />
                        <span>{t.printReady}</span>
                      </>
                    ) : (
                      <>
                        <Printer className="h-3.5 w-3.5" />
                        <span>{t.printPdf}</span>
                      </>
                    )}
                  </motion.button>

                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close modal"
                    className="cursor-pointer rounded-lg p-2 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div
                data-lenis-prevent
                className="flex-1 overflow-y-auto bg-[var(--bg-surface)] p-5 sm:p-6"
              >
                {renderReportContent(false)}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
