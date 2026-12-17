"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, HelpCircle, RotateCcw, X } from "lucide-react";
import { NumberOdometer } from "@/components/motion/NumberOdometer";
import { cn, formatNaira } from "@/lib/format";
import type { AppLanguage } from "@/lib/i18n";

interface SlipRow {
  id: string;
  label: string;
  amount: number;
  status: "income" | "not_income" | "ask";
}

const SLIP_ROWS: SlipRow[] = [
  { id: "r1", label: "DEEL / UPWORK USD PAYOUT", amount: 842_000, status: "income" },
  { id: "r2", label: "TRF FROM MUMMY UPKEEP", amount: 120_000, status: "not_income" },
  { id: "r3", label: "SELF TRF KUDA → GTBANK", amount: 450_000, status: "not_income" },
  { id: "r4", label: "GIFT FROM STUDIO CLIENT", amount: 350_000, status: "ask" },
];

interface HeroInteractiveSlipProps {
  language: AppLanguage;
}

/**
 * Interactive Hero Proof-of-Concept Stamp Slip (ATM of WetinIOwe in Olive & Bone Luxury Style)
 * Lets judges click [Income] vs [Not income] on an ambiguous Nigerian transfer and watch
 * taxable income recalculate live inside 3 seconds of landing.
 */
export function HeroInteractiveSlip({ language }: HeroInteractiveSlipProps) {
  const [revealedCount, setRevealedCount] = useState(4);
  const [askDecision, setAskDecision] = useState<"pending" | "income" | "not_income">("pending");
  const [replaySeed, setReplaySeed] = useState(0);

  useEffect(() => {
    if (replaySeed === 0) return;
    setRevealedCount(0);
    setAskDecision("pending");
    const timers: number[] = [];
    SLIP_ROWS.forEach((_, idx) => {
      const id = window.setTimeout(() => {
        setRevealedCount(idx + 1);
      }, 220 * (idx + 1));
      timers.push(id);
    });
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [replaySeed]);

  const totalCameIn = SLIP_ROWS.reduce((acc, r) => acc + r.amount, 0);
  const taxableIncome =
    842_000 + (askDecision === "income" ? 350_000 : 0);

  const isPidgin = language === "pidgin";

  return (
    <div className="editorial-sheet relative overflow-hidden rounded-xl bg-[var(--bg-surface)]/92 shadow-sm backdrop-blur-md">
      {/* Top Heritage Olive Hairline */}
      <div className="h-[2px] w-full bg-gradient-to-r from-[var(--brand)] via-[var(--gold)] to-transparent" />

      {/* Slip Header */}
      <div className="flex items-center justify-between border-b border-dashed border-[var(--border-strong)] px-4 py-2.5">
        <span className="font-num text-[10px] font-bold tracking-[0.14em] text-[var(--ink-muted)] uppercase">
          {isPidgin ? "LIVE INFLOW CHECK" : "LIVE STATEMENT CHECK"}
        </span>
        <button
          type="button"
          onClick={() => setReplaySeed((s) => s + 1)}
          className="inline-flex cursor-pointer items-center gap-1 text-[10.5px] font-semibold text-[var(--ink-muted)] transition hover:text-[var(--brand)]"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Replay</span>
        </button>
      </div>

      {/* Stamped Rows */}
      <div className="divide-y divide-[var(--border-hairline)] px-4">
        {SLIP_ROWS.map((row, idx) => {
          const isStamped = idx < revealedCount;
          const resolvedStatus =
            row.status === "ask"
              ? askDecision === "pending"
                ? "ask"
                : askDecision
              : row.status;

          return (
            <div key={row.id} className="py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-num text-[11px] font-semibold text-[var(--ink-primary)]">
                  {row.label}
                </span>

                <div className="flex shrink-0 items-center gap-2.5">
                  <span className="font-num text-[11.5px] font-bold text-[var(--ink-primary)]">
                    ₦{(row.amount / 1000).toFixed(0)}k
                  </span>

                  <AnimatePresence mode="wait" initial={false}>
                    {isStamped ? (
                      <motion.span
                        key={`${row.id}-${resolvedStatus}`}
                        initial={{ scale: 1.25, opacity: 0, rotate: -4 }}
                        animate={{ scale: 1, opacity: 1, rotate: 0 }}
                        transition={{ type: "spring", stiffness: 420, damping: 24 }}
                        className={cn(
                          "font-num inline-flex w-[94px] items-center justify-center gap-1 rounded border px-1.5 py-0.5 text-[9.5px] font-extrabold tracking-wide uppercase",
                          resolvedStatus === "income"
                            ? "border-[var(--brand-border)] bg-[var(--brand-soft)] text-[var(--brand)]"
                            : resolvedStatus === "not_income"
                            ? "border-[var(--alert-border)] bg-[var(--alert-soft)] text-[var(--alert)]"
                            : "border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold)]"
                        )}
                      >
                        {resolvedStatus === "income" ? (
                          <>
                            <Check className="h-2.5 w-2.5" />
                            <span>INCOME</span>
                          </>
                        ) : resolvedStatus === "not_income" ? (
                          <>
                            <X className="h-2.5 w-2.5" />
                            <span>NOT INCOME</span>
                          </>
                        ) : (
                          <>
                            <HelpCircle className="h-2.5 w-2.5" />
                            <span>ASK ME</span>
                          </>
                        )}
                      </motion.span>
                    ) : (
                      <span className="inline-block h-5 w-[94px] rounded bg-[var(--bg-subtle)]/70" />
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Interactive Prompt on the Ambiguous "Gift" Transfer */}
              {row.status === "ask" && isStamped && (
                <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-[var(--gold-border)] bg-[var(--gold-soft)]/55 px-2.5 py-1.5">
                  <span className="text-[11px] font-medium text-[var(--ink-secondary)]">
                    {isPidgin
                      ? "Try am: na work pay for dis 'gift'?"
                      : "Try it: was this \"gift\" for work?"}
                  </span>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setAskDecision("income")}
                      className={cn(
                        "cursor-pointer rounded px-2 py-0.5 text-[10.5px] font-bold transition",
                        askDecision === "income"
                          ? "bg-[var(--brand)] text-[var(--on-brand)]"
                          : "border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--brand)]"
                      )}
                    >
                      Income
                    </button>
                    <button
                      type="button"
                      onClick={() => setAskDecision("not_income")}
                      className={cn(
                        "cursor-pointer rounded px-2 py-0.5 text-[10.5px] font-bold transition",
                        askDecision === "not_income"
                          ? "bg-[var(--alert)] text-white"
                          : "border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--alert)]"
                      )}
                    >
                      {isPidgin ? "No be am" : "Not income"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Live Odometer Receipt Footer */}
      <div className="flex items-center justify-between border-t border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2.5">
        <div>
          <p className="font-num text-[9.5px] font-bold tracking-wider text-[var(--ink-muted)] uppercase">
            {isPidgin ? "TOTAL ENTER" : "CAME IN"}
          </p>
          <p className="font-num mt-0.5 text-sm font-extrabold text-[var(--ink-secondary)]">
            {formatNaira(totalCameIn)}
          </p>
        </div>

        <div className="text-right">
          <p className="font-num text-[9.5px] font-bold tracking-wider text-[var(--brand)] uppercase">
            {isPidgin ? "REAL TAXABLE" : "COUNTS AS INCOME"}
          </p>
          <div className="mt-0.5">
            <NumberOdometer
              value={formatNaira(taxableIncome)}
              className="text-base font-extrabold text-[var(--brand)]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
