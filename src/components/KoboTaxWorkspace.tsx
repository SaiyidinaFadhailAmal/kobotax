"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BandBreakdownChart } from "@/components/BandBreakdownChart";
import { ComplianceRadars } from "@/components/ComplianceRadars";
import { FilingPrepModal } from "@/components/FilingPrepModal";
import { HeroPersonaBar } from "@/components/HeroPersonaBar";
import { HowAndMythsSection } from "@/components/HowAndMythsSection";
import { KoboTaxLogo } from "@/components/KoboTaxLogo";
import { SmoothScrollProvider } from "@/components/motion/SmoothScrollProvider";
import { ToastStack, type ToastItem } from "@/components/motion/ToastStack";
import { Navbar } from "@/components/Navbar";
import { PasteAlertsModal } from "@/components/PasteAlertsModal";
import { PidginCopilotDrawer } from "@/components/PidginCopilotDrawer";
import { ShareShieldCardModal } from "@/components/ShareShieldCardModal";
import { StatementAuditorTable } from "@/components/StatementAuditorTable";
import {
  TaxCommandSummary,
  type WorkspaceTab,
} from "@/components/TaxCommandSummary";
import { parseStatementCsv } from "@/lib/csvParser";
import {
  DEFAULT_FX_RATE_USD_TO_NGN,
  SAMPLE_PERSONAS,
  type SamplePersona,
} from "@/lib/fixtures/samplePersonas";
import { cn, formatNaira } from "@/lib/format";
import { UI_COPY, type AppLanguage } from "@/lib/i18n";
import {
  classifyStatementFallback,
  classifyTransactionFallback,
} from "@/lib/tax/fallbackClassifier";
import {
  NTA_2026_CONSTANTS,
  TAX_CATEGORY_META,
  computeAuditTaxSummary,
  resolveTransactionNgnAmount,
  type AuditedTransaction,
  type RawTransaction,
  type TaxCategory,
  type TaxpayerProfile,
} from "@/lib/tax/nta2026";

function personaToProfile(persona: SamplePersona, monthsLate = 3): TaxpayerProfile {
  return {
    name: persona.name,
    role: persona.role,
    location: persona.location,
    entityType: persona.entityType,
    fxRateUsdToNgn: DEFAULT_FX_RATE_USD_TO_NGN,
    isTenant: persona.isTenant,
    annualRentPaidNgn: persona.annualRentPaidNgn,
    pensionContributionNgn: persona.pensionContributionNgn,
    nhfContributionNgn: persona.nhfContributionNgn,
    isProfessionalServices: persona.isProfessionalServices,
    fixedAssetsNgn: persona.fixedAssetsNgn,
    assumedMonthsLate: monthsLate,
  };
}

export function KoboTaxWorkspace() {
  const initialPersona = SAMPLE_PERSONAS[0];
  const initialAudited = useMemo(
    () => classifyStatementFallback(initialPersona.transactions),
    [initialPersona]
  );

  const [language, setLanguage] = useState<AppLanguage>("en");
  const [activePersonaId, setActivePersonaId] = useState<string | null>(initialPersona.id);
  const [profile, setProfile] = useState<TaxpayerProfile>(() =>
    personaToProfile(initialPersona, 3)
  );
  const [baselineTransactions, setBaselineTransactions] =
    useState<AuditedTransaction[]>(initialAudited);
  const [transactions, setTransactions] = useState<AuditedTransaction[]>(initialAudited);
  const [monthsLate, setMonthsLate] = useState<number>(3);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("xray");

  const [isAuditing, setIsAuditing] = useState(false);
  const [auditSource, setAuditSource] = useState<"gemini" | "deterministic-fallback" | null>(
    "deterministic-fallback"
  );
  const [auditNotice, setAuditNotice] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const [copilotOpen, setCopilotOpen] = useState(false);
  const [filingPackOpen, setFilingPackOpen] = useState(false);
  const [pasteAlertsOpen, setPasteAlertsOpen] = useState(false);
  const [shareCardOpen, setShareCardOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastCounterRef = useRef(1);
  const tabAnchorRef = useRef<HTMLDivElement | null>(null);

  const t = UI_COPY[language];

  const pushToast = useCallback(
    (title: string, detail?: string, tone: "emerald" | "alert" = "emerald") => {
      const id = `toast-${toastCounterRef.current++}`;
      setToasts((prev) => [...prev.slice(-4), { id, title, detail, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3400);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleLanguageChange = useCallback(
    (nextLang: AppLanguage) => {
      if (nextLang === language) return;
      setLanguage(nextLang);
      pushToast(
        nextLang === "pidgin" ? "Switched to Naija Pidgin" : "Switched to English",
        nextLang === "pidgin"
          ? "Full interface + AI Copilot don enter Pidgin"
          : "Full interface + AI Copilot set to English"
      );
    },
    [language, pushToast]
  );

  const summary = useMemo(
    () =>
      computeAuditTaxSummary(transactions, {
        ...profile,
        assumedMonthsLate: monthsLate,
      }),
    [transactions, profile, monthsLate]
  );

  const hasOverrides = useMemo(
    () =>
      transactions.length !== baselineTransactions.length ||
      transactions.some((tx) => tx.userOverridden),
    [transactions, baselineTransactions.length]
  );

  const handleUpdateProfile = useCallback((patch: Partial<TaxpayerProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleJumpTab = useCallback((tab: WorkspaceTab) => {
    setActiveTab(tab);
    tabAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, []);

  const runServerAudit = useCallback(async (rawTxs: RawTransaction[]) => {
    setIsAuditing(true);
    setAuditNotice(null);
    try {
      const res = await fetch("/api/audit-statement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transactions: rawTxs }),
      });
      const data = (await res.json()) as {
        transactions?: AuditedTransaction[];
        source?: "gemini" | "deterministic-fallback";
        warning?: string;
      };

      if (Array.isArray(data.transactions) && data.transactions.length > 0) {
        setBaselineTransactions(data.transactions);
        setTransactions(data.transactions);
        setAuditSource(data.source ?? "deterministic-fallback");
        if (data.warning) setAuditNotice(data.warning);
        return data.transactions;
      }
    } catch {
      // Deterministic fallback already applied
    } finally {
      setIsAuditing(false);
    }
    return null;
  }, []);

  const handleSelectPersona = useCallback(
    (persona: SamplePersona) => {
      setActivePersonaId(persona.id);
      setUploadedFileName(null);
      setAuditNotice(null);
      const nextMonthsLate = persona.id === "bello-sme" ? 6 : 3;
      setMonthsLate(nextMonthsLate);
      setProfile(personaToProfile(persona, nextMonthsLate));

      const instantAudited = classifyStatementFallback(persona.transactions);
      setBaselineTransactions(instantAudited);
      setTransactions(instantAudited);
      setAuditSource("deterministic-fallback");

      pushToast(
        persona.shortName,
        persona.highlightStat,
        persona.id === "chidinma-agency" ? "alert" : "emerald"
      );

      void runServerAudit(persona.transactions);
    },
    [pushToast, runServerAudit]
  );

  const handleUploadCsvText = useCallback(
    async (csvText: string, fileName: string) => {
      const rawTxs = parseStatementCsv(csvText, fileName, profile.fxRateUsdToNgn);
      if (rawTxs.length === 0) {
        setAuditNotice(
          "No valid transaction rows detected. Download Sample CSV to check columns."
        );
        return;
      }

      setActivePersonaId(null);
      setUploadedFileName(fileName);

      const localAudited = classifyStatementFallback(rawTxs);
      setBaselineTransactions(localAudited);
      setTransactions(localAudited);

      const detectedRent = localAudited
        .filter((tx) => tx.category === "rent_payment")
        .reduce((acc, tx) => acc + resolveTransactionNgnAmount(tx, profile.fxRateUsdToNgn), 0);
      const detectedPension = localAudited
        .filter((tx) => tx.category === "statutory_deduction")
        .reduce((acc, tx) => acc + resolveTransactionNgnAmount(tx, profile.fxRateUsdToNgn), 0);

      setProfile({
        name: fileName.replace(/\.csv$/i, ""),
        role: "Uploaded Nigerian Bank Statement",
        location: "Nigeria",
        entityType: "individual",
        fxRateUsdToNgn: profile.fxRateUsdToNgn,
        isTenant: detectedRent > 0,
        annualRentPaidNgn: detectedRent,
        pensionContributionNgn: detectedPension,
        nhfContributionNgn: 0,
        isProfessionalServices: false,
        fixedAssetsNgn: 0,
        assumedMonthsLate: 3,
      });

      pushToast(`Audited ${fileName}`, `${rawTxs.length} rows classified`);
      setActiveTab("xray");

      const serverAudited = await runServerAudit(rawTxs);
      if (serverAudited) {
        const srvRent = serverAudited
          .filter((tx) => tx.category === "rent_payment")
          .reduce((acc, tx) => acc + resolveTransactionNgnAmount(tx, profile.fxRateUsdToNgn), 0);
        const srvPension = serverAudited
          .filter((tx) => tx.category === "statutory_deduction")
          .reduce((acc, tx) => acc + resolveTransactionNgnAmount(tx, profile.fxRateUsdToNgn), 0);
        if (srvRent > 0 || srvPension > 0) {
          setProfile((prev) => ({
            ...prev,
            isTenant: srvRent > 0 ? true : prev.isTenant,
            annualRentPaidNgn: srvRent > 0 ? srvRent : prev.annualRentPaidNgn,
            pensionContributionNgn: srvPension > 0 ? srvPension : prev.pensionContributionNgn,
          }));
        }
      }
    },
    [profile.fxRateUsdToNgn, pushToast, runServerAudit]
  );

  const handleUploadBinaryFile = useCallback(
    async (base64: string, mimeType: string, fileName: string) => {
      setIsAuditing(true);
      setAuditNotice(null);
      try {
        const res = await fetch("/api/audit-statement", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileData: base64,
            mimeType,
            fileName,
            fxRateUsdToNgn: profile.fxRateUsdToNgn,
          }),
        });
        const data = (await res.json()) as {
          transactions?: AuditedTransaction[];
          source?: "gemini" | "deterministic-fallback";
          warning?: string;
        };

        if (data.warning) setAuditNotice(data.warning);

        if (Array.isArray(data.transactions) && data.transactions.length > 0) {
          setActivePersonaId(null);
          setUploadedFileName(fileName);
          setBaselineTransactions(data.transactions);
          setTransactions(data.transactions);
          setAuditSource(data.source ?? "gemini");

          const detectedRent = data.transactions
            .filter((tx) => tx.category === "rent_payment")
            .reduce((acc, tx) => acc + resolveTransactionNgnAmount(tx, profile.fxRateUsdToNgn), 0);
          const detectedPension = data.transactions
            .filter((tx) => tx.category === "statutory_deduction")
            .reduce((acc, tx) => acc + resolveTransactionNgnAmount(tx, profile.fxRateUsdToNgn), 0);

          setProfile({
            name: fileName.replace(/\.(pdf|png|jpe?g|webp)$/i, ""),
            role: "Gemini Vision Statement",
            location: "Nigeria",
            entityType: "individual",
            fxRateUsdToNgn: profile.fxRateUsdToNgn,
            isTenant: detectedRent > 0,
            annualRentPaidNgn: detectedRent,
            pensionContributionNgn: detectedPension,
            nhfContributionNgn: 0,
            isProfessionalServices: false,
            fixedAssetsNgn: 0,
            assumedMonthsLate: 3,
          });
          pushToast(`Scanned ${fileName}`, `${data.transactions.length} rows via OCR`);
          setActiveTab("xray");
        }
      } catch {
        setAuditNotice("OCR unreachable — upload a CSV export or try a profile.");
      } finally {
        setIsAuditing(false);
      }
    },
    [profile.fxRateUsdToNgn, pushToast]
  );

  const handleChangeCategory = useCallback(
    (txId: string, newCategory: TaxCategory) => {
      const target = transactions.find((tx) => tx.id === txId);
      if (!target || target.category === newCategory) return;

      const oldCategory = target.category;
      const ngn = resolveTransactionNgnAmount(target, profile.fxRateUsdToNgn);

      setTransactions((prev) =>
        prev.map((tx) =>
          tx.id === txId
            ? {
                ...tx,
                category: newCategory,
                userOverridden: true,
                reason: "Reclassified manually — live 2026 NTA recalculated",
              }
            : tx
        )
      );

      if (oldCategory === "rent_payment" || newCategory === "rent_payment") {
        setProfile((p) => {
          const delta = newCategory === "rent_payment" ? ngn : -ngn;
          const nextRent = Math.max(0, p.annualRentPaidNgn + delta);
          return {
            ...p,
            annualRentPaidNgn: nextRent,
            isTenant: nextRent > 0 ? true : p.isTenant,
          };
        });
      }

      if (oldCategory === "statutory_deduction" || newCategory === "statutory_deduction") {
        setProfile((p) => {
          const delta = newCategory === "statutory_deduction" ? ngn : -ngn;
          return {
            ...p,
            pensionContributionNgn: Math.max(0, p.pensionContributionNgn + delta),
          };
        });
      }

      pushToast(
        newCategory === "non_taxable_personal"
          ? `Shielded ${formatNaira(ngn)}`
          : `Set to ${TAX_CATEGORY_META[newCategory].shortLabel}`,
        target.narration
      );
    },
    [transactions, profile.fxRateUsdToNgn, pushToast]
  );

  const handleDeleteTransaction = useCallback(
    (txId: string) => {
      const target = transactions.find((tx) => tx.id === txId);
      if (!target) return;
      const ngn = resolveTransactionNgnAmount(target, profile.fxRateUsdToNgn);

      setTransactions((prev) => prev.filter((tx) => tx.id !== txId));

      if (target.category === "rent_payment") {
        setProfile((p) => ({
          ...p,
          annualRentPaidNgn: Math.max(0, p.annualRentPaidNgn - ngn),
        }));
      } else if (target.category === "statutory_deduction") {
        setProfile((p) => ({
          ...p,
          pensionContributionNgn: Math.max(0, p.pensionContributionNgn - ngn),
        }));
      }

      pushToast("Removed transaction", target.narration, "alert");
    },
    [transactions, profile.fxRateUsdToNgn, pushToast]
  );

  const handleResetOverrides = useCallback(() => {
    setTransactions(baselineTransactions);
    if (activePersonaId) {
      const persona = SAMPLE_PERSONAS.find((p) => p.id === activePersonaId);
      if (persona) {
        setProfile(personaToProfile(persona, monthsLate));
      }
    }
    pushToast("Restored original audit", "All manual edits cleared");
  }, [baselineTransactions, activePersonaId, monthsLate, pushToast]);

  const handleAddTransaction = useCallback(
    (raw: RawTransaction) => {
      const classified = classifyTransactionFallback(raw);
      const audited: AuditedTransaction = {
        ...raw,
        ...classified,
        userOverridden: true,
      };
      setTransactions((prev) => [audited, ...prev]);

      if (audited.category === "rent_payment") {
        setProfile((p) => ({
          ...p,
          isTenant: true,
          annualRentPaidNgn: p.annualRentPaidNgn + audited.amount,
        }));
      } else if (audited.category === "statutory_deduction") {
        setProfile((p) => ({
          ...p,
          pensionContributionNgn: p.pensionContributionNgn + audited.amount,
        }));
      }

      pushToast(
        `Added · ${TAX_CATEGORY_META[audited.category].shortLabel}`,
        audited.narration
      );
    },
    [pushToast]
  );

  const handleAuditParsedAlerts = useCallback(
    async (rawTxs: RawTransaction[]) => {
      if (rawTxs.length === 0) return;
      setActivePersonaId(null);
      setUploadedFileName("Pasted Bank Alerts");
      setAuditNotice(null);

      const localAudited = classifyStatementFallback(rawTxs);
      setBaselineTransactions(localAudited);
      setTransactions(localAudited);

      const detectedRent = localAudited
        .filter((tx) => tx.category === "rent_payment")
        .reduce((acc, tx) => acc + resolveTransactionNgnAmount(tx, profile.fxRateUsdToNgn), 0);
      const detectedPension = localAudited
        .filter((tx) => tx.category === "statutory_deduction")
        .reduce((acc, tx) => acc + resolveTransactionNgnAmount(tx, profile.fxRateUsdToNgn), 0);

      setProfile({
        name: "Pasted Bank Alerts",
        role: "SMS / Email Nigerian Bank Alerts",
        location: "Nigeria",
        entityType: "individual",
        fxRateUsdToNgn: profile.fxRateUsdToNgn,
        isTenant: detectedRent > 0,
        annualRentPaidNgn: detectedRent,
        pensionContributionNgn: detectedPension,
        nhfContributionNgn: 0,
        isProfessionalServices: false,
        fixedAssetsNgn: 0,
        assumedMonthsLate: 3,
      });

      pushToast("Audited Pasted Alerts", `${rawTxs.length} alerts classified live`);
      setActiveTab("xray");
      void runServerAudit(rawTxs);
    },
    [profile.fxRateUsdToNgn, pushToast, runServerAudit]
  );

  const handleBulkChangeCategory = useCallback(
    (txIds: string[], newCategory: TaxCategory, groupLabel: string) => {
      const idSet = new Set(txIds);
      setTransactions((prev) =>
        prev.map((tx) =>
          idSet.has(tx.id)
            ? {
                ...tx,
                category: newCategory,
                userOverridden: true,
                reason: `Bulk-updated sender "${groupLabel}" — recalculated live`,
              }
            : tx
        )
      );
      pushToast(
        `${txIds.length} ${txIds.length === 1 ? "row" : "rows"} → ${TAX_CATEGORY_META[newCategory].shortLabel}`,
        groupLabel
      );
    },
    [pushToast]
  );

  const isOverlayOpen =
    copilotOpen || filingPackOpen || pasteAlertsOpen || shareCardOpen;

  const workspaceTabs: {
    id: WorkspaceTab;
    num: string;
    label: string;
    badge?: string;
  }[] = [
    {
      id: "xray",
      num: "01",
      label: t.tabs.xray,
      badge: String(transactions.length),
    },
    {
      id: "simulator",
      num: "02",
      label: t.tabs.simulator,
    },
    {
      id: "compliance",
      num: "03",
      label: t.tabs.compliance,
      badge: `${Math.round(summary.bankRadar.percentOfThreshold)}%`,
    },
  ];

  return (
    <SmoothScrollProvider paused={isOverlayOpen}>
      {/* Stage the Focus (Reel 2 #6) */}
      <motion.div
        animate={{
          scale: isOverlayOpen ? 0.986 : 1,
          filter: isOverlayOpen ? "saturate(0.75) brightness(0.95)" : "saturate(1) brightness(1)",
        }}
        transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
        className="flex min-h-screen origin-top flex-col bg-[var(--bg-canvas)]"
      >
        <Navbar
          language={language}
          onChangeLanguage={handleLanguageChange}
          onOpenFilingPack={() => setFilingPackOpen(true)}
          onOpenCopilot={() => setCopilotOpen(true)}
          activePersonaName={profile.name}
        />

        <HeroPersonaBar
          language={language}
          activePersonaId={activePersonaId}
          onSelectPersona={handleSelectPersona}
          onUploadCsvText={handleUploadCsvText}
          onUploadBinaryFile={handleUploadBinaryFile}
          onOpenPasteAlerts={() => setPasteAlertsOpen(true)}
          isAuditing={isAuditing}
          auditSource={auditSource}
          auditNotice={auditNotice}
          uploadedFileName={uploadedFileName}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          {/* Unified Swiss Verdict Ledger Band */}
          <TaxCommandSummary
            language={language}
            summary={summary}
            profile={profile}
            onJumpTab={handleJumpTab}
            onOpenShareCard={() => setShareCardOpen(true)}
          />

          {/* Tailored Luxury Architectural 3-Tab Switcher (Crisp Gold Indices + Balanced Proportions) */}
          <div
            ref={tabAnchorRef}
            className="no-print editorial-sheet flex items-center justify-between overflow-x-auto rounded-xl px-2 sm:px-3"
          >
            <nav
              aria-label="Workspace sections"
              className="flex w-full items-center gap-1 sm:gap-2"
            >
              {workspaceTabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "relative inline-flex shrink-0 cursor-pointer items-center gap-2 px-3 py-3.5 text-xs font-bold transition-colors sm:px-4 sm:text-[13px]",
                      active
                        ? "text-[var(--ink-primary)]"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]"
                    )}
                  >
                    <span
                      className={cn(
                        "font-num text-[10.5px] font-bold",
                        active ? "text-[var(--gold)]" : "text-[var(--ink-muted)]/75"
                      )}
                    >
                      {tab.num}
                    </span>
                    <span className="whitespace-nowrap">{tab.label}</span>
                    {tab.badge && (
                      <span
                        className={cn(
                          "font-num rounded-full border px-2 py-0.5 text-[10px] font-bold",
                          active
                            ? "border-[var(--brand-border)] bg-[var(--brand-soft)] text-[var(--brand)]"
                            : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-muted)]"
                        )}
                      >
                        {tab.badge}
                      </span>
                    )}

                    {active && (
                      <motion.span
                        layoutId="workspace-tab-underline"
                        transition={{ type: "spring", stiffness: 400, damping: 32 }}
                        className="absolute inset-x-3 bottom-0 h-[2.5px] rounded-t-full bg-[var(--brand)]"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Active Workspace Stage */}
          <AnimatePresence mode="wait" initial={false}>
            {activeTab === "xray" && (
              <motion.div
                key="tab-xray"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              >
                <StatementAuditorTable
                  language={language}
                  transactions={transactions}
                  fxRateUsdToNgn={profile.fxRateUsdToNgn}
                  auditSource={auditSource}
                  onChangeCategory={handleChangeCategory}
                  onBulkChangeCategory={handleBulkChangeCategory}
                  onDeleteTransaction={handleDeleteTransaction}
                  onResetOverrides={handleResetOverrides}
                  onAddTransaction={handleAddTransaction}
                  hasOverrides={hasOverrides}
                />
              </motion.div>
            )}

            {activeTab === "simulator" && (
              <motion.div
                key="tab-simulator"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              >
                <BandBreakdownChart
                  language={language}
                  profile={profile}
                  summary={summary}
                  onUpdateProfile={handleUpdateProfile}
                />
              </motion.div>
            )}

            {activeTab === "compliance" && (
              <motion.div
                key="tab-compliance"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              >
                <ComplianceRadars
                  language={language}
                  summary={summary}
                  profile={profile}
                  monthsLate={monthsLate}
                  onChangeMonthsLate={setMonthsLate}
                />
              </motion.div>
            )}
          </AnimatePresence>
          {/* How It Works (3 Steps) + 2026 Tax Myths vs. Facts */}
          <HowAndMythsSection language={language} />
        </main>

        {/* Minimal Institutional Footer */}
        <footer className="no-print mt-12 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/70 pb-20 sm:pb-10">
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--ink-primary)]">
                <KoboTaxLogo size={20} />
                <span>KoboTax</span>
                <span className="text-[var(--ink-muted)]">·</span>
                <span className="font-medium text-[var(--ink-secondary)]">
                  {t.footer.builtFor}
                </span>
              </div>
              <span className="font-num text-[11px] text-[var(--ink-muted)]">
                {t.footer.guardrail}
              </span>
            </div>

            <p className="mt-3 text-[11px] leading-relaxed text-[var(--ink-muted)]">
              {NTA_2026_CONSTANTS.LEGAL_DISCLAIMER}
            </p>
          </div>
        </footer>
      </motion.div>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />

      <PidginCopilotDrawer
        open={copilotOpen}
        onOpenChange={setCopilotOpen}
        language={language}
        onChangeLanguage={handleLanguageChange}
        profile={profile}
        summary={summary}
      />

      <FilingPrepModal
        open={filingPackOpen}
        onClose={() => setFilingPackOpen(false)}
        language={language}
        profile={profile}
        summary={summary}
        transactions={transactions}
        onExportSuccess={(kind) =>
          pushToast(
            kind === "csv" ? t.modal.csvExported : t.modal.printReady,
            profile.name
          )
        }
      />

      <PasteAlertsModal
        open={pasteAlertsOpen}
        onClose={() => setPasteAlertsOpen(false)}
        language={language}
        fxRateUsdToNgn={profile.fxRateUsdToNgn}
        onAuditParsedAlerts={(txs) => void handleAuditParsedAlerts(txs)}
      />

      <ShareShieldCardModal
        open={shareCardOpen}
        onClose={() => setShareCardOpen(false)}
        language={language}
        profile={profile}
        summary={summary}
        onDownloaded={() => pushToast("Saved 2026 Shield PNG", "Ready to share on X (#zurahack)")}
      />
    </SmoothScrollProvider>
  );
}
