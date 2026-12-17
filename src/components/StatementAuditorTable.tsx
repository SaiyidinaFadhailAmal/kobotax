"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronDown,
  Filter,
  Layers,
  List,
  Plus,
  RotateCcw,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { cn, formatCurrency, formatNaira } from "@/lib/format";
import { UI_COPY, type AppLanguage } from "@/lib/i18n";
import {
  TAX_CATEGORY_META,
  resolveTransactionNgnAmount,
  type AuditedTransaction,
  type RawTransaction,
  type TaxCategory,
} from "@/lib/tax/nta2026";

interface StatementAuditorTableProps {
  language: AppLanguage;
  transactions: AuditedTransaction[];
  fxRateUsdToNgn: number;
  auditSource: "gemini" | "deterministic-fallback" | null;
  onChangeCategory: (txId: string, newCategory: TaxCategory) => void;
  onBulkChangeCategory: (txIds: string[], newCategory: TaxCategory, groupLabel: string) => void;
  onDeleteTransaction: (txId: string) => void;
  onResetOverrides: () => void;
  onAddTransaction: (tx: RawTransaction) => void;
  hasOverrides: boolean;
}

type FilterKey =
  | "all"
  | "income"
  | "non_taxable_personal"
  | "deductible_business_expense"
  | "relief";

type ViewMode = "line" | "source";

const ALL_CATEGORIES: TaxCategory[] = [
  "taxable_income_ngn",
  "taxable_income_fx",
  "non_taxable_personal",
  "deductible_business_expense",
  "rent_payment",
  "statutory_deduction",
  "personal_expense",
];

function getCategoryClasses(category: TaxCategory): string {
  switch (category) {
    case "non_taxable_personal":
    case "rent_payment":
    case "statutory_deduction":
      return "border-[var(--brand-border)] bg-[var(--brand-soft)] text-[var(--brand)]";
    case "taxable_income_fx":
    case "taxable_income_ngn":
      return "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)]";
    case "deductible_business_expense":
      return "border-[var(--brand-border)]/70 bg-[var(--bg-elevated)] text-[var(--brand)]";
    case "personal_expense":
    default:
      return "border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)]";
  }
}

/**
 * Extracts a clean sender/source grouping key for Nigerian bank narrations
 * (e.g. "DEEL INC PAYOUT - Q2" -> "DEEL INC PAYOUT", "ARM PENSION RSA Q1" -> "ARM PENSION RSA").
 */
function deriveSourceGroupKey(tx: AuditedTransaction): string {
  const beforeDash = tx.narration.split(/\s+[-–]\s+/)[0]?.trim() || tx.narration;
  const normalized = beforeDash
    .replace(/\b(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC|Q1|Q2|Q3|Q4|202\d)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  return normalized.length >= 4 ? normalized : tx.bank.toUpperCase();
}

export function StatementAuditorTable({
  language,
  transactions,
  fxRateUsdToNgn,
  auditSource,
  onChangeCategory,
  onBulkChangeCategory,
  onDeleteTransaction,
  onResetOverrides,
  onAddTransaction,
  hasOverrides,
}: StatementAuditorTableProps) {
  const t = UI_COPY[language].ledger;
  const isPidgin = language === "pidgin";
  const [viewMode, setViewMode] = useState<ViewMode>("line");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [search, setSearch] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

  const [newBank, setNewBank] = useState("Kuda Bank");
  const [newNarration, setNewNarration] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [newDirection, setNewDirection] = useState<"credit" | "debit">("credit");
  const [newCurrency, setNewCurrency] = useState<"NGN" | "USD">("NGN");

  // Provenance breakdown (ATM WetinIOwe transparency: rules · AI · you)
  const provenance = useMemo(() => {
    const edited = transactions.filter((tx) => tx.userOverridden).length;
    const autoCount = transactions.length - edited;
    return {
      rules: auditSource === "gemini" ? 0 : autoCount,
      ai: auditSource === "gemini" ? autoCount : 0,
      you: edited,
    };
  }, [transactions, auditSource]);

  const counts = useMemo(() => {
    return {
      all: transactions.length,
      income: transactions.filter(
        (tx) => tx.category === "taxable_income_ngn" || tx.category === "taxable_income_fx"
      ).length,
      non_taxable_personal: transactions.filter(
        (tx) => tx.category === "non_taxable_personal"
      ).length,
      deductible_business_expense: transactions.filter(
        (tx) => tx.category === "deductible_business_expense"
      ).length,
      relief: transactions.filter(
        (tx) => tx.category === "rent_payment" || tx.category === "statutory_deduction"
      ).length,
    };
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "income" &&
          (tx.category === "taxable_income_ngn" || tx.category === "taxable_income_fx")) ||
        (filter === "relief" &&
          (tx.category === "rent_payment" || tx.category === "statutory_deduction")) ||
        tx.category === filter;

      if (!matchesFilter) return false;
      if (!q) return true;
      return (
        tx.narration.toLowerCase().includes(q) ||
        tx.bank.toLowerCase().includes(q) ||
        tx.reason.toLowerCase().includes(q) ||
        TAX_CATEGORY_META[tx.category].shortLabel.toLowerCase().includes(q)
      );
    });
  }, [transactions, filter, search]);

  // Grouped By-Source view for 1-click bulk reconciliation (ATM WetinIOwe!)
  const groupedSources = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        banks: Set<string>;
        txs: AuditedTransaction[];
        totalNgn: number;
        direction: "credit" | "debit";
        hasFx: boolean;
      }
    >();

    for (const tx of filtered) {
      const key = deriveSourceGroupKey(tx);
      const ngn = resolveTransactionNgnAmount(tx, fxRateUsdToNgn);
      const existing = map.get(key);
      if (existing) {
        existing.txs.push(tx);
        existing.banks.add(tx.bank);
        existing.totalNgn += ngn;
        if (tx.originalCurrency !== "NGN") existing.hasFx = true;
      } else {
        map.set(key, {
          key,
          banks: new Set([tx.bank]),
          txs: [tx],
          totalNgn: ngn,
          direction: tx.direction,
          hasFx: tx.originalCurrency !== "NGN",
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => b.totalNgn - a.totalNgn);
  }, [filtered, fxRateUsdToNgn]);

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number.parseFloat(newAmount.replace(/,/g, ""));
    if (!newNarration.trim() || !Number.isFinite(numeric) || numeric <= 0) return;

    const isUsd = newCurrency === "USD";
    onAddTransaction({
      id: `manual-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      bank: newBank.trim() || "Kuda Bank",
      narration: newNarration.trim().toUpperCase(),
      amount: isUsd ? Math.round(numeric * fxRateUsdToNgn) : Math.round(numeric),
      originalCurrency: newCurrency,
      originalAmount: isUsd ? numeric : undefined,
      direction: newDirection,
    });

    setNewNarration("");
    setNewAmount("");
    setShowAddForm(false);
  };

  const filterTabs: { key: FilterKey; label: string; count: number }[] = [
    { key: "all", label: t.filters.all, count: counts.all },
    { key: "income", label: t.filters.income, count: counts.income },
    { key: "non_taxable_personal", label: t.filters.shielded, count: counts.non_taxable_personal },
    { key: "deductible_business_expense", label: t.filters.expenses, count: counts.deductible_business_expense },
    { key: "relief", label: t.filters.relief, count: counts.relief },
  ];

  return (
    <section
      aria-label="Mixed-Account Statement X-Ray"
      className="no-print editorial-sheet overflow-hidden rounded-xl"
    >
      {/* Ruled Ledger Header */}
      <div className="border-b border-[var(--border-hairline)] px-4 py-4 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-base font-extrabold tracking-[-0.02em] text-[var(--ink-primary)]">
                {t.title}
              </h2>
              {/* Provenance Transparency Pill (rules · AI · you) */}
              <span className="font-num rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--ink-secondary)]">
                {provenance.rules} rules · {provenance.ai} AI · {provenance.you}{" "}
                {isPidgin ? "you" : "you"}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">{t.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Each Line vs By Source Bulk Switcher (Proper accessible <button> elements!) */}
            <div
              role="group"
              aria-label="Ledger view mode"
              className="inline-flex h-8 items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5"
            >
              <button
                type="button"
                onClick={() => setViewMode("line")}
                className={cn(
                  "inline-flex h-6.5 cursor-pointer items-center gap-1 rounded-md px-2.5 text-[11px] font-bold transition",
                  viewMode === "line"
                    ? "bg-[var(--brand)] text-[var(--on-brand)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                )}
              >
                <List className="h-3 w-3" />
                <span>{isPidgin ? "Each line" : "Each line"}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("source")}
                className={cn(
                  "inline-flex h-6.5 cursor-pointer items-center gap-1 rounded-md px-2.5 text-[11px] font-bold transition",
                  viewMode === "source"
                    ? "bg-[var(--brand)] text-[var(--on-brand)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                )}
              >
                <Layers className="h-3 w-3" />
                <span>
                  {isPidgin ? "By sender" : "By sender"} ({groupedSources.length})
                </span>
              </button>
            </div>

            {hasOverrides && (
              <button
                type="button"
                onClick={onResetOverrides}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-secondary)] transition hover:border-[var(--brand)] hover:text-[var(--brand)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t.reset}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-soft)] px-3 text-xs font-bold text-[var(--brand)] transition hover:bg-[var(--brand)] hover:text-[var(--on-brand)]"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.addRow}
            </button>
          </div>
        </div>

        {/* Inline Quick-Add Form */}
        <AnimatePresence initial={false}>
          {showAddForm && (
            <motion.form
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onSubmit={handleQuickAdd}
              className="overflow-hidden"
            >
              <div className="mt-4 grid grid-cols-1 gap-2 border-t border-[var(--border-hairline)] pt-4 sm:grid-cols-12">
                <input
                  type="text"
                  value={newBank}
                  onChange={(e) => setNewBank(e.target.value)}
                  placeholder="Bank"
                  className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--ink-primary)] focus:border-[var(--brand)] focus:outline-none sm:col-span-2"
                />
                <input
                  type="text"
                  value={newNarration}
                  onChange={(e) => setNewNarration(e.target.value)}
                  placeholder="Narration (e.g. MUMMY UPKEEP, STARLINK, DEEL)"
                  required
                  className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--ink-primary)] focus:border-[var(--brand)] focus:outline-none sm:col-span-4"
                />
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={newAmount}
                  onChange={(e) => setNewAmount(e.target.value)}
                  placeholder="Amount"
                  required
                  className="font-num h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--ink-primary)] focus:border-[var(--brand)] focus:outline-none sm:col-span-2"
                />
                <select
                  value={newCurrency}
                  onChange={(e) => setNewCurrency(e.target.value as "NGN" | "USD")}
                  aria-label="Currency"
                  className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 text-xs font-semibold text-[var(--ink-primary)] focus:border-[var(--brand)] focus:outline-none sm:col-span-1"
                >
                  <option value="NGN">NGN</option>
                  <option value="USD">USD</option>
                </select>
                <select
                  value={newDirection}
                  onChange={(e) => setNewDirection(e.target.value as "credit" | "debit")}
                  aria-label="Direction"
                  className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 text-xs font-semibold text-[var(--ink-primary)] focus:border-[var(--brand)] focus:outline-none sm:col-span-1"
                >
                  <option value="credit">In</option>
                  <option value="debit">Out</option>
                </select>
                <button
                  type="submit"
                  className="h-9 cursor-pointer rounded-lg bg-[var(--brand)] px-3 text-xs font-bold text-[var(--on-brand)] transition hover:bg-[var(--brand-hover)] sm:col-span-2"
                >
                  {t.classifyBtn}
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Crisp Filter Strip + Search */}
        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {filterTabs.map((tab) => {
              const active = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors duration-100",
                    active
                      ? "border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      "font-num text-[10.5px]",
                      active ? "opacity-80" : "text-[var(--ink-muted)]"
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-60">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="h-8 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] pr-3 pl-8 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand)] focus:bg-[var(--bg-surface)] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* VIEW 1: BY SENDER / SOURCE BULK RECONCILIATION */}
      {viewMode === "source" ? (
        <div className="divide-y divide-[var(--border-hairline)]">
          {groupedSources.map((group) => {
            const ids = group.txs.map((tx) => tx.id);
            const allShielded = group.txs.every(
              (tx) => tx.category === "non_taxable_personal"
            );
            const allTaxable = group.txs.every(
              (tx) =>
                tx.category === "taxable_income_ngn" ||
                tx.category === "taxable_income_fx"
            );
            const isCredit = group.direction === "credit";

            return (
              <div
                key={group.key}
                className={cn(
                  "flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-[var(--bg-subtle)]/45 sm:flex-row sm:items-center sm:justify-between sm:px-6",
                  allShielded && "bg-[var(--brand-soft)]/35"
                )}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-[13px] font-bold text-[var(--ink-primary)]">
                      {group.key}
                    </p>
                    <span className="font-num rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--ink-secondary)]">
                      {group.txs.length} {group.txs.length === 1 ? "line" : "lines"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                    {Array.from(group.banks).join(" · ")} ·{" "}
                    {TAX_CATEGORY_META[group.txs[0].category].shortLabel}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                  <span
                    className={cn(
                      "font-num text-sm font-extrabold",
                      isCredit ? "text-[var(--brand)]" : "text-[var(--ink-primary)]"
                    )}
                  >
                    {isCredit ? "+" : "−"}
                    {formatNaira(group.totalNgn)}
                  </span>

                  {isCredit ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onBulkChangeCategory(
                            ids,
                            group.hasFx ? "taxable_income_fx" : "taxable_income_ngn",
                            group.key
                          )
                        }
                        className={cn(
                          "h-8 cursor-pointer rounded-lg border px-2.5 text-[11px] font-bold transition",
                          allTaxable
                            ? "border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]"
                            : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--brand)] hover:text-[var(--brand)]"
                        )}
                      >
                        {isPidgin ? "All Income" : "All Taxable"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onBulkChangeCategory(ids, "non_taxable_personal", group.key)
                        }
                        className={cn(
                          "h-8 cursor-pointer rounded-lg border px-2.5 text-[11px] font-bold transition",
                          allShielded
                            ? "border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--gold)]"
                            : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--brand)]"
                        )}
                      >
                        {isPidgin ? "Shield All" : "All Not Income"}
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onBulkChangeCategory(ids, "deductible_business_expense", group.key)
                        }
                        className={cn(
                          "h-8 cursor-pointer rounded-lg border px-2.5 text-[11px] font-bold transition",
                          group.txs.every((tx) => tx.category === "deductible_business_expense")
                            ? "border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]"
                            : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
                        )}
                      >
                        Work Cost
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onBulkChangeCategory(ids, "personal_expense", group.key)
                        }
                        className={cn(
                          "h-8 cursor-pointer rounded-lg border px-2.5 text-[11px] font-bold transition",
                          group.txs.every((tx) => tx.category === "personal_expense")
                            ? "border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--ink-primary)]"
                            : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
                        )}
                      >
                        Personal
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* VIEW 2: EACH LINE INTERACTIVE X-RAY LEDGER WITH SMOOTH COLLAPSE REFLOW */
        <div className="divide-y divide-[var(--border-hairline)]">
          <AnimatePresence initial={false} mode="popLayout">
            {filtered.map((tx) => {
              const ngnAmount = resolveTransactionNgnAmount(tx, fxRateUsdToNgn);
              const isCredit = tx.direction === "credit";
              const isShielded = tx.category === "non_taxable_personal";
              const isExpanded = expandedRowId === tx.id;

              return (
                <motion.div
                  key={tx.id}
                  layout
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0, overflow: "hidden" }}
                  transition={{
                    layout: { type: "spring", stiffness: 360, damping: 32 },
                    opacity: { duration: 0.16 },
                    height: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
                  }}
                  className={cn(
                    "px-4 py-3.5 transition-colors hover:bg-[var(--bg-subtle)]/45 sm:px-6",
                    isShielded && "bg-[var(--brand-soft)]/35"
                  )}
                >
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <button
                      type="button"
                      onClick={() => setExpandedRowId(isExpanded ? null : tx.id)}
                      className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left"
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border",
                          isCredit
                            ? "border-[var(--brand-border)] bg-[var(--brand-soft)] text-[var(--brand)]"
                            : "border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)]"
                        )}
                      >
                        {isCredit ? (
                          <ArrowDownLeft className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        )}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-[13px] font-bold text-[var(--ink-primary)]">
                            {tx.narration}
                          </p>
                          {tx.flag && (
                            <span
                              className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--alert)]"
                              title={tx.flag}
                            />
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--ink-muted)]">
                          <span className="font-num">{tx.date}</span>
                          <span>·</span>
                          <span className="font-medium text-[var(--ink-secondary)]">
                            {tx.bank}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[10.5px]">
                            <ChevronDown
                              className={cn(
                                "h-3 w-3 transition-transform",
                                isExpanded && "rotate-180"
                              )}
                            />
                            {isExpanded ? t.hideNote : t.why}
                          </span>
                        </div>
                      </div>
                    </button>

                    <div className="flex flex-wrap items-center justify-between gap-2.5 pl-9 md:justify-end md:pl-0">
                      <div className="text-left md:min-w-[132px] md:text-right">
                        <div
                          className={cn(
                            "font-num text-sm font-bold",
                            isCredit ? "text-[var(--brand)]" : "text-[var(--ink-primary)]"
                          )}
                        >
                          {isCredit ? "+" : "−"}
                          {formatNaira(ngnAmount)}
                        </div>
                        {tx.originalCurrency !== "NGN" && tx.originalAmount && (
                          <div className="font-num text-[10.5px] font-medium text-[var(--ink-muted)]">
                            {formatCurrency(tx.originalAmount, tx.originalCurrency)}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {isCredit && (
                          <button
                            type="button"
                            onClick={() =>
                              onChangeCategory(
                                tx.id,
                                isShielded
                                  ? tx.originalCurrency !== "NGN"
                                    ? "taxable_income_fx"
                                    : "taxable_income_ngn"
                                  : "non_taxable_personal"
                              )
                            }
                            className={cn(
                              "inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border px-2.5 text-[11px] font-bold transition",
                              isShielded
                                ? "border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]"
                                : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--brand)] hover:text-[var(--brand)]"
                            )}
                          >
                            {isShielded ? (
                              <>
                                <ShieldCheck className="h-3.5 w-3.5" />
                                <span>{t.shieldedBtn}</span>
                              </>
                            ) : (
                              <>
                                <Shield className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">{t.shieldBtn}</span>
                              </>
                            )}
                          </button>
                        )}

                        <div className="relative inline-flex h-8 items-center">
                          <select
                            aria-label={`Classification for ${tx.narration}`}
                            value={tx.category}
                            onChange={(e) =>
                              onChangeCategory(tx.id, e.target.value as TaxCategory)
                            }
                            className={cn(
                              "h-8 cursor-pointer appearance-none rounded-lg border pr-7 pl-2.5 text-[11px] font-bold transition focus:border-[var(--brand)] focus:outline-none",
                              getCategoryClasses(tx.category)
                            )}
                          >
                            {ALL_CATEGORIES.map((cat) => (
                              <option
                                key={cat}
                                value={cat}
                                className="bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                              >
                                {TAX_CATEGORY_META[cat].shortLabel}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 opacity-65" />
                        </div>

                        <button
                          type="button"
                          onClick={() => onDeleteTransaction(tx.id)}
                          aria-label={`Remove ${tx.narration}`}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--alert-soft)] hover:text-[var(--alert)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="mt-2.5 ml-9 flex flex-wrap items-center justify-between gap-2 border-l-2 border-[var(--brand)] pl-3 text-xs text-[var(--ink-secondary)]">
                          <span>{tx.reason}</span>
                          <div className="flex items-center gap-2">
                            {tx.flag && (
                              <span className="inline-flex items-center gap-1 rounded bg-[var(--alert-soft)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--alert)]">
                                <AlertCircle className="h-3 w-3" />
                                {tx.flag}
                              </span>
                            )}
                            <span className="font-num text-[10.5px] text-[var(--ink-muted)]">
                              {Math.round(tx.confidence * 100)}% conf.
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
          <Filter className="h-5 w-5 text-[var(--ink-muted)]" />
          <p className="mt-2 text-sm font-bold text-[var(--ink-primary)]">{t.emptyTitle}</p>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">{t.emptyDesc}</p>
        </div>
      )}
    </section>
  );
}
