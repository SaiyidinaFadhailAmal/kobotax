"use client";

import { motion } from "motion/react";
import { AlertOctagon, Radar, Scale } from "lucide-react";
import { NumberOdometer } from "@/components/motion/NumberOdometer";
import { RoughHighlight } from "@/components/motion/RoughHighlight";
import { compactNaira, cn, formatNaira } from "@/lib/format";
import { UI_COPY, type AppLanguage } from "@/lib/i18n";
import {
  calculateLateFilingPenalty,
  type AuditTaxSummary,
  type TaxpayerProfile,
} from "@/lib/tax/nta2026";

interface ComplianceRadarsProps {
  language: AppLanguage;
  summary: AuditTaxSummary;
  profile: TaxpayerProfile;
  monthsLate: number;
  onChangeMonthsLate: (months: number) => void;
}

export function ComplianceRadars({
  language,
  summary,
  profile,
  monthsLate,
  onChangeMonthsLate,
}: ComplianceRadarsProps) {
  const t = UI_COPY[language].compliance;
  const penalty = calculateLateFilingPenalty(monthsLate, summary.activeAnnualTax);
  const { bankRadar } = summary;
  const isIndividual = profile.entityType === "individual";

  const clampedRadarRatio = Math.min(1, Math.max(0.03, bankRadar.percentOfThreshold / 100));
  const unoptimizedTax = isIndividual
    ? summary.individual.taxWithoutExpensesAndRent
    : summary.company.totalTax + summary.company.taxSavedByExpenses;
  const savedByDeductions = isIndividual
    ? summary.individual.taxSavedByExpensesAndRent
    : summary.company.taxSavedByExpenses;
  const optimizedRatio =
    unoptimizedTax > 0 ? Math.max(6, (summary.activeAnnualTax / unoptimizedTax) * 100) : 0;

  const isRadarHigh = bankRadar.status === "exceeded" || bankRadar.status === "approaching";

  return (
    <section
      aria-label="Compliance Telemetry Sheet"
      className="no-print editorial-sheet overflow-hidden rounded-xl"
    >
      {/* Unified 3-Column Ruled Telemetry Band (Zero Boxy AI Card Grid!) */}
      <div className="grid grid-cols-1 divide-y divide-[var(--border-hairline)] lg:grid-cols-3 lg:divide-x lg:divide-y-0">
        {/* Col 1: NRS Bank-Reporting Radial Arc Gauge */}
        <div className="flex flex-col justify-between p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-tight text-[var(--ink-primary)]">
              <Radar className="h-4 w-4 text-[var(--brand)]" />
              {t.radarTitle}
            </span>
            <span
              className={cn(
                "rounded px-2 py-0.5 text-[10.5px] font-bold",
                isRadarHigh
                  ? "bg-[var(--alert-soft)] text-[var(--alert)]"
                  : "bg-[var(--brand-soft)] text-[var(--brand)]"
              )}
            >
              {bankRadar.status === "exceeded"
                ? t.reportable
                : bankRadar.status === "approaching"
                ? t.nearCap
                : t.safe}
            </span>
          </div>

          <div className="my-5 flex items-center justify-center">
            <div className="relative flex h-32 w-48 items-end justify-center">
              <svg viewBox="0 0 180 100" className="h-full w-full overflow-visible">
                <path
                  d="M 18 90 A 72 72 0 0 1 162 90"
                  fill="none"
                  stroke="var(--bg-subtle)"
                  strokeWidth="10"
                  strokeLinecap="round"
                />
                <motion.path
                  d="M 18 90 A 72 72 0 0 1 162 90"
                  fill="none"
                  stroke={isRadarHigh ? "var(--alert)" : "var(--brand)"}
                  strokeWidth="10"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: clampedRadarRatio }}
                  transition={{ type: "spring", stiffness: 120, damping: 22 }}
                />
              </svg>
              <div className="absolute bottom-1 text-center">
                <NumberOdometer
                  value={`${Math.round(bankRadar.percentOfThreshold)}%`}
                  className="text-3xl font-extrabold text-[var(--ink-primary)]"
                />
                <p className="font-num mt-0.5 text-[11px] text-[var(--ink-muted)]">
                  {compactNaira(bankRadar.cumulativeFlows)} / {compactNaira(bankRadar.threshold)}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-[var(--border-hairline)] pt-3 text-xs">
            <div>
              <span className="text-[10.5px] text-[var(--ink-muted)]">{t.inflows}</span>
              <p className="font-num font-bold text-[var(--brand)]">
                {compactNaira(bankRadar.totalInflows)}
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10.5px] text-[var(--ink-muted)]">{t.outflows}</span>
              <p className="font-num font-bold text-[var(--ink-primary)]">
                {compactNaira(bankRadar.totalOutflows)}
              </p>
            </div>
          </div>
        </div>

        {/* Col 2: NTAA Section 101 Penalty Simulator */}
        <div className="flex flex-col justify-between p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-tight text-[var(--ink-primary)]">
              <AlertOctagon className="h-4 w-4 text-[var(--alert)]" />
              {t.ntaaTitle}
            </span>
            <span className="rounded bg-[var(--alert-soft)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--alert)]">
              {t.zeroTaxBadge}
            </span>
          </div>

          <div className="my-4">
            <NumberOdometer
              value={formatNaira(penalty.lateFilingFine)}
              className="text-3xl font-extrabold text-[var(--alert)] sm:text-4xl"
            />
            <p className="mt-1 text-xs text-[var(--ink-muted)]">{t.ntaaRule}</p>

            <div className="mt-4">
              <div className="flex justify-between text-xs">
                <label htmlFor="months-late-slider" className="text-[var(--ink-secondary)]">
                  {t.delayLabel}
                </label>
                <span className="font-num font-bold text-[var(--ink-primary)]">
                  {monthsLate} {monthsLate === 1 ? "mo" : "mos"}
                </span>
              </div>
              <input
                id="months-late-slider"
                type="range"
                min={0}
                max={12}
                step={1}
                value={monthsLate}
                onChange={(e) => onChangeMonthsLate(Number(e.target.value))}
                className="kobo-slider mt-2 w-full"
              />
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-3 text-xs">
            <span className="text-[var(--ink-muted)]">{t.unpaidPenalty}</span>
            <span className="font-num font-extrabold text-[var(--alert)]">
              {formatNaira(penalty.totalPenalty)}
            </span>
          </div>
        </div>

        {/* Col 3: CRA Abolished Visual Delta */}
        <div className="flex flex-col justify-between p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-tight text-[var(--ink-primary)]">
              <Scale className="h-4 w-4 text-[var(--brand)]" />
              {isIndividual ? t.craTitleIndividual : t.craTitleCompany}
            </span>
            <span className="font-num rounded bg-[var(--brand-soft)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--brand)]">
              {t.savePrefix} {compactNaira(savedByDeductions)}
            </span>
          </div>

          <div className="my-5 space-y-4">
            <div>
              <div className="mb-1.5 flex justify-between text-xs">
                <span className="text-[var(--ink-muted)]">{t.withoutShield}</span>
                <RoughHighlight
                  type="strike-through"
                  tone="alert"
                  strokeWidth={2}
                  delayMs={300}
                  triggerKey={`${profile.name}-${unoptimizedTax}`}
                  show={savedByDeductions > 0}
                >
                  <span className="font-num font-bold text-[var(--ink-secondary)]">
                    {formatNaira(unoptimizedTax)}
                  </span>
                </RoughHighlight>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                <div className="h-full w-full rounded-full bg-[var(--border-strong)]" />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex justify-between text-xs">
                <span className="font-bold text-[var(--brand)]">{t.withShield}</span>
                <span className="font-num font-extrabold text-[var(--brand)]">
                  {formatNaira(summary.activeAnnualTax)}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                <motion.div
                  initial={false}
                  animate={{ width: `${Math.min(100, optimizedRatio)}%` }}
                  transition={{ type: "spring", stiffness: 180, damping: 26 }}
                  className="h-full rounded-full bg-[var(--brand)]"
                />
              </div>
            </div>
          </div>

          <p className="border-t border-[var(--border-hairline)] pt-3 text-[11px] text-[var(--ink-muted)]">
            {t.proofReminder}
          </p>
        </div>
      </div>
    </section>
  );
}
