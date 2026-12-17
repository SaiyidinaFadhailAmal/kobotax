"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, ClipboardPaste, Landmark, Sparkles, X } from "lucide-react";
import { EXAMPLE_NIGERIAN_ALERTS, parseBankAlertsText } from "@/lib/alertParser";
import { cn } from "@/lib/format";
import type { AppLanguage } from "@/lib/i18n";
import type { RawTransaction } from "@/lib/tax/nta2026";

interface PasteAlertsModalProps {
  open: boolean;
  onClose: () => void;
  language: AppLanguage;
  fxRateUsdToNgn: number;
  onAuditParsedAlerts: (txs: RawTransaction[]) => void;
}

const BANK_EXPORT_GUIDES = [
  { bank: "OPay", steps: "App → Finance / History → Statement → Select 2026 dates → Download CSV/PDF." },
  { bank: "Kuda", steps: "App → Account → Statement of Account → Pick Jan–Dec 2026 → Email PDF/CSV." },
  { bank: "GTBank", steps: "GTWorld / Internet Banking → Account Statement → Select 2026 → Export CSV." },
  { bank: "Moniepoint", steps: "Business App → Transactions → Filter 2026 → Export Statement CSV." },
  { bank: "Grey / Payoneer", steps: "USD Wallet → Transactions → Export CSV for 2026 (auto-converted at FX rate)." },
  { bank: "Access / Zenith / UBA", steps: "Mobile App → Statements → Select Jan–Dec 2026 → Download PDF or copy SMS alerts." },
];

export function PasteAlertsModal({
  open,
  onClose,
  language,
  fxRateUsdToNgn,
  onAuditParsedAlerts,
}: PasteAlertsModalProps) {
  const isPidgin = language === "pidgin";
  const [text, setText] = useState("");
  const [showBankGuide, setShowBankGuide] = useState(false);

  const previewCount = useMemo(() => {
    if (!text.trim()) return 0;
    return parseBankAlertsText(text, fxRateUsdToNgn).length;
  }, [text, fxRateUsdToNgn]);

  const handleSubmit = () => {
    const parsed = parseBankAlertsText(text, fxRateUsdToNgn);
    if (parsed.length === 0) return;
    onAuditParsedAlerts(parsed);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Paste Nigerian Bank Alerts"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 backdrop-blur-xs sm:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <ClipboardPaste className="h-4 w-4 text-[var(--brand)]" />
                <h2 className="text-sm font-extrabold text-[var(--ink-primary)] sm:text-base">
                  {isPidgin ? "Paste Bank SMS / Email Alerts" : "Paste Nigerian Bank Alerts"}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Paste Alerts modal"
                className="cursor-pointer rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div data-lenis-prevent className="flex-1 space-y-4 overflow-y-auto p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[var(--ink-secondary)]">
                  {isPidgin
                    ? "Copy your GTB, Kuda, OPay, Grey or Access SMS/email alerts paste am here (one alert per line)."
                    : "Paste SMS, WhatsApp, or email credit/debit alerts (one per line) — parsed 100% locally in your browser."}
                </p>

                <button
                  type="button"
                  onClick={() => setText(EXAMPLE_NIGERIAN_ALERTS)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--gold-border)] bg-[var(--gold-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--gold)] transition hover:opacity-85"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>{isPidgin ? "Use Example Alerts" : "Load Example Alerts"}</span>
                </button>
              </div>

              <textarea
                rows={8}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={`GTBank Credit Alert: NGN 3,410,000 | DEEL REMOTE PAYOUT\nKuda Credit Alert: ₦850,000 from MUMMY UPKEEP\nOPay Debit Alert: ₦120,000 IKEJA ELECTRIC BAND A`}
                className="font-num w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3 text-xs leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand)] focus:bg-[var(--bg-surface)] focus:outline-none"
              />

              {/* Collapsible Nigerian Bank Export Guide */}
              <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
                <button
                  type="button"
                  onClick={() => setShowBankGuide((prev) => !prev)}
                  className="flex w-full cursor-pointer items-center justify-between px-3.5 py-2.5 text-left text-xs font-bold text-[var(--ink-primary)]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Landmark className="h-3.5 w-3.5 text-[var(--brand)]" />
                    {isPidgin
                      ? "How to get statement from OPay, Kuda, GTB, Moniepoint..."
                      : "How do I download my statement from Nigerian banks?"}
                  </span>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 text-[var(--ink-muted)] transition-transform",
                      showBankGuide && "rotate-180"
                    )}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {showBankGuide && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden border-t border-[var(--border-hairline)]"
                    >
                      <div className="grid grid-cols-1 gap-2 p-3.5 text-[11px] sm:grid-cols-2">
                        {BANK_EXPORT_GUIDES.map((g) => (
                          <div key={g.bank} className="space-y-0.5">
                            <p className="font-bold text-[var(--brand)]">{g.bank}</p>
                            <p className="text-[var(--ink-secondary)]">{g.steps}</p>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-5 py-3.5">
              <span className="font-num text-xs font-semibold text-[var(--ink-secondary)]">
                {previewCount > 0
                  ? `${previewCount} ${isPidgin ? "alerts ready" : "alerts detected"}`
                  : isPidgin
                  ? "Paste alert or tap Example"
                  : "Paste alerts or load example"}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 cursor-pointer rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={previewCount === 0}
                  onClick={handleSubmit}
                  className="h-9 cursor-pointer rounded-lg bg-[var(--brand)] px-4 text-xs font-bold text-[var(--on-brand)] transition hover:bg-[var(--brand-hover)] disabled:opacity-40"
                >
                  {isPidgin ? "Audit Alerts Now" : "Run 2026 Tax Audit"}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
