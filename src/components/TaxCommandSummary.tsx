"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  AlertOctagon,
  ArrowRight,
  Radar,
  Share2,
  ShieldCheck,
  Volume2,
  VolumeX,
} from "lucide-react";
import { KoboLottie } from "@/components/motion/KoboLottie";
import { NumberOdometer } from "@/components/motion/NumberOdometer";
import { RoughHighlight } from "@/components/motion/RoughHighlight";
import { compactNaira, cn, formatNaira, formatPercent } from "@/lib/format";
import { UI_COPY, type AppLanguage } from "@/lib/i18n";
import type { AuditTaxSummary, TaxpayerProfile } from "@/lib/tax/nta2026";

export type WorkspaceTab = "xray" | "simulator" | "compliance";

interface TaxCommandSummaryProps {
  language: AppLanguage;
  summary: AuditTaxSummary;
  profile: TaxpayerProfile;
  onJumpTab: (tab: WorkspaceTab) => void;
  onOpenShareCard: () => void;
}

/**
 * Strictly 3-color tonal progression for the 6 PIT bands:
 * Soft neutral-emerald → deep sovereign emerald → terracotta for top bracket.
 */
const BAND_TONES = [
  "bg-[var(--brand)]/20",
  "bg-[var(--brand)]/45",
  "bg-[var(--brand)]/72",
  "bg-[var(--brand)]",
  "bg-[var(--alert)]/70",
  "bg-[var(--alert)]",
];

export function TaxCommandSummary({
  language,
  summary,
  profile,
  onJumpTab,
  onOpenShareCard,
}: TaxCommandSummaryProps) {
  const t = UI_COPY[language].verdict;
  const [speaking, setSpeaking] = useState(false);
  const isIndividual = summary.entityType === "individual";
  const radarPercent = Math.round(summary.bankRadar.percentOfThreshold);
  const radarStatus = summary.bankRadar.status;
  const isProfTrap = !isIndividual && summary.company.professionalServicesTrapDelta > 0;
  const isSmallZeroCit = !isIndividual && summary.company.isSmallCompanyExempt;

  const handleHearVerdict = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    const spokenText =
      language === "pidgin"
        ? `How far ${profile.name.split(" ")[0]}. For 2026 Nigeria Tax Act, your estimated tax bill na ${formatNaira(summary.activeAnnualTax)}. KoboTax don shield ${formatNaira(summary.excludedPersonalInflows)} in personal transfers wey no join income. Remember to file before 31 March 2027 to dodge 100,000 Naira monthly fine.`
        : `Here is your 2026 KoboTax verdict for ${profile.name}. Your estimated annual tax under the Nigeria Tax Act 2025 is ${formatNaira(summary.activeAnnualTax)}. KoboTax shielded ${formatNaira(summary.excludedPersonalInflows)} in non-taxable personal transfers. File before March 31, 2027 to avoid Section 101 penalties.`;

    const utterance = new SpeechSynthesisUtterance(spokenText);
    utterance.lang = "en-NG";
    utterance.rate = 0.98;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const shieldHeadlineValue =
    summary.totalShieldedSavings > 0
      ? summary.totalShieldedSavings
      : summary.excludedPersonalInflows;

  const shieldHeadlineLabel =
    summary.totalShieldedSavings > 0 ? t.shieldLabelTax : t.shieldLabelFlows;

  return (
    <section
      aria-label="2026 Tax Verdict Ledger"
      className="no-print editorial-sheet overflow-hidden rounded-xl"
    >
      {/* Luxury Champagne Gold Top Hairline Trim */}
      <div className="h-[2px] w-full bg-gradient-to-r from-[var(--brand)] via-[var(--gold)]/70 to-transparent" />

      {/* Unified 3-Column Hairline-Divided Swiss Verdict Ledger */}
      <div className="grid grid-cols-1 divide-y divide-[var(--border-hairline)] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* COL 1 (5 COLS): Primary 2026 Tax Liability + 6-Band Tonal Bar */}
        <div className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-bold tracking-[0.14em] text-[var(--ink-muted)] uppercase">
                {isIndividual ? t.annualPit : t.annualCit} ·{" "}
                {profile.entityType === "individual" ? t.individual : t.company}
              </span>

              <span
                className={cn(
                  "font-num rounded-full px-2 py-0.5 text-[10.5px] font-bold",
                  summary.activeAnnualTax === 0
                    ? "bg-[var(--brand-soft)] text-[var(--brand)]"
                    : isProfTrap
                    ? "bg-[var(--alert-soft)] text-[var(--alert)]"
                    : "bg-[var(--bg-subtle)] text-[var(--ink-secondary)]"
                )}
              >
                {summary.activeAnnualTax === 0
                  ? t.exemptZero
                  : `${formatPercent(summary.activeEffectiveRate)} ${t.effectiveSuffix}`}
              </span>
            </div>

            <div className="mt-3.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <NumberOdometer
                value={formatNaira(summary.activeAnnualTax)}
                className={cn(
                  "text-3xl font-extrabold sm:text-[40px]",
                  isProfTrap ? "text-[var(--alert)]" : "text-[var(--ink-primary)]"
                )}
              />
              <span className="font-num text-xs font-semibold text-[var(--ink-muted)]">
                {formatNaira(summary.activeMonthlyTax)}/mo
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--ink-secondary)]">
              <span>
                {t.gross}:{" "}
                <strong className="font-num text-[var(--ink-primary)]">
                  {compactNaira(summary.grossTaxableIncome)}
                </strong>
              </span>
              <span>
                {isIndividual ? t.chargeable : t.profit}:{" "}
                <strong className="font-num text-[var(--ink-primary)]">
                  {compactNaira(
                    isIndividual
                      ? summary.individual.chargeableIncome
                      : summary.company.assessableProfit
                  )}
                </strong>
              </span>
              {isIndividual ? (
                <span>
                  {t.rentRelief}:{" "}
                  <strong className="font-num text-[var(--brand)]">
                    −{compactNaira(summary.individual.rentRelief)}
                  </strong>
                </span>
              ) : (
                <span>
                  {t.vat}:{" "}
                  <strong
                    className={
                      summary.company.vatExempt
                        ? "text-[var(--brand)]"
                        : "text-[var(--alert)]"
                    }
                  >
                    {summary.company.vatExempt ? t.vatExempt : t.vatRequired}
                  </strong>
                </span>
              )}
            </div>
          </div>

          {/* Tonal 6-Band / Turnover Bar */}
          <div className="mt-5 border-t border-[var(--border-hairline)] pt-3.5">
            {isIndividual ? (
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-medium text-[var(--ink-muted)]">
                    {t.bandDistLabel}
                  </span>
                  <span className="font-num font-bold text-[var(--brand)]">
                    {t.topSlice}: {Math.round(summary.individual.marginalRate * 100)}%
                  </span>
                </div>
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  {summary.individual.chargeableIncome > 0 ? (
                    summary.individual.bands
                      .filter((b) => b.taxableInBand > 0)
                      .map((band) => {
                        const pct =
                          (band.taxableInBand / summary.individual.chargeableIncome) * 100;
                        return (
                          <motion.div
                            key={band.band}
                            initial={false}
                            animate={{ width: `${Math.max(4, pct)}%` }}
                            transition={{ type: "spring", stiffness: 200, damping: 26 }}
                            className={cn(
                              "h-full border-r border-[var(--bg-surface)] last:border-r-0",
                              BAND_TONES[band.band - 1]
                            )}
                            title={`${band.shortLabel} @ ${Math.round(band.rate * 100)}%: ${formatNaira(band.taxInBand)}`}
                          />
                        );
                      })
                  ) : (
                    <div className="h-full w-full bg-[var(--brand-soft)]" />
                  )}
                </div>
              </div>
            ) : (
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-medium text-[var(--ink-muted)]">
                    {t.turnoverBandLabel}
                  </span>
                  <span className="font-num font-bold text-[var(--ink-primary)]">
                    {compactNaira(summary.company.annualTurnover)}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1 text-center font-num text-[10px]">
                  <div
                    className={cn(
                      "rounded py-1 font-bold",
                      summary.company.annualTurnover <= 50_000_000
                        ? "bg-[var(--brand-soft)] text-[var(--brand)]"
                        : "bg-[var(--bg-subtle)] text-[var(--ink-muted)]"
                    )}
                  >
                    ≤ ₦50M · 0%
                  </div>
                  <div
                    className={cn(
                      "rounded py-1 font-bold",
                      summary.company.annualTurnover > 50_000_000 &&
                        summary.company.annualTurnover <= 100_000_000
                        ? "bg-[var(--alert-soft)] text-[var(--alert)]"
                        : "bg-[var(--bg-subtle)] text-[var(--ink-muted)]"
                    )}
                  >
                    ₦50M–₦100M
                  </div>
                  <div
                    className={cn(
                      "rounded py-1 font-bold",
                      summary.company.annualTurnover > 100_000_000
                        ? "bg-[var(--alert-soft)] text-[var(--alert)]"
                        : "bg-[var(--bg-subtle)] text-[var(--ink-muted)]"
                    )}
                  >
                    &gt; ₦100M · 34%
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* COL 2 (4 COLS): Light/Dark-Consistent Olive Shield Column with Lottie + Rough Notation Brackets */}
        <div className="flex flex-col justify-between bg-[var(--brand-soft)]/50 p-5 sm:p-6 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold tracking-[0.14em] text-[var(--brand)] uppercase">
                <KoboLottie variant="shield-pulse" size={18} />
                {shieldHeadlineLabel}
              </span>
              <span className="font-num rounded-full border border-[var(--brand-border)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--brand)]">
                {summary.excludedPersonalCount} {t.shieldedCountSuffix}
              </span>
            </div>

            <div className="mt-3.5 pl-1">
              <RoughHighlight
                type="bracket"
                brackets={["left", "right"]}
                tone="gold"
                strokeWidth={1.8}
                padding={[2, 8]}
                delayMs={420}
                triggerKey={`${profile.name}-${shieldHeadlineValue}`}
              >
                <NumberOdometer
                  value={formatNaira(shieldHeadlineValue)}
                  className="text-3xl font-extrabold text-[var(--brand)] sm:text-[38px]"
                />
              </RoughHighlight>
            </div>

            <p className="mt-2.5 min-h-[32px] text-xs leading-relaxed text-[var(--ink-secondary)]">
              <strong className="font-num text-[var(--ink-primary)]">
                {formatNaira(summary.excludedPersonalInflows)}
              </strong>{" "}
              {t.excludedNoteSuffix}
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--brand-border)] pt-3.5">
            <button
              type="button"
              onClick={() => onJumpTab("xray")}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[var(--brand)] underline-offset-4 hover:underline"
            >
              <span>{t.ctaXray}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleHearVerdict}
                title={speaking ? "Stop audio readout" : "Hear spoken verdict summary"}
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-[var(--brand-border)] bg-[var(--bg-surface)] px-2 text-[10.5px] font-bold text-[var(--ink-primary)] transition hover:border-[var(--brand)] hover:text-[var(--brand)]"
              >
                {speaking ? (
                  <VolumeX className="h-3 w-3 text-[var(--alert)]" />
                ) : (
                  <Volume2 className="h-3 w-3 text-[var(--brand)]" />
                )}
                <span>{speaking ? "Stop" : language === "pidgin" ? "Hear Am" : "Hear it"}</span>
              </button>

              <button
                type="button"
                onClick={onOpenShareCard}
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-[var(--brand-border)] bg-[var(--bg-surface)] px-2 text-[10.5px] font-bold text-[var(--brand)] transition hover:bg-[var(--brand)] hover:text-[var(--on-brand)]"
              >
                <Share2 className="h-3 w-3" />
                <span>{language === "pidgin" ? "Share" : "Share Card"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* COL 3 (3 COLS): Two Stacked Hairline Telemetry Rows */}
        <div className="grid grid-cols-2 divide-x divide-[var(--border-hairline)] lg:col-span-3 lg:grid-cols-1 lg:divide-x-0 lg:divide-y">
          <button
            type="button"
            onClick={() => onJumpTab("compliance")}
            className="flex cursor-pointer flex-col justify-between p-5 text-left transition-colors hover:bg-[var(--bg-subtle)]/55"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold tracking-[0.12em] text-[var(--ink-muted)] uppercase">
                <Radar className="h-3.5 w-3.5 text-[var(--brand)]" />
                {t.nrsRadar}
              </span>
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  radarStatus === "exceeded" || radarStatus === "approaching"
                    ? "bg-[var(--alert)]"
                    : "bg-[var(--brand)]"
                )}
              />
            </div>

            <div className="mt-2.5 flex items-baseline gap-1.5">
              <NumberOdometer
                value={`${radarPercent}%`}
                className={cn(
                  "text-2xl font-extrabold",
                  radarStatus === "exceeded"
                    ? "text-[var(--alert)]"
                    : "text-[var(--ink-primary)]"
                )}
              />
              <span className="font-num text-[11px] text-[var(--ink-muted)]">
                / {compactNaira(summary.bankRadar.threshold)}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onJumpTab("compliance")}
            className="flex cursor-pointer flex-col justify-between p-5 text-left transition-colors hover:bg-[var(--bg-subtle)]/55"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold tracking-[0.12em] text-[var(--ink-muted)] uppercase">
                <AlertOctagon className="h-3.5 w-3.5 text-[var(--alert)]" />
                {t.ntaaFine}
              </span>
              <span className="font-num text-[10.5px] font-semibold text-[var(--ink-muted)]">
                {summary.penaltyAtSelectedMonths.monthsLate}mo
              </span>
            </div>

            <div className="mt-2.5 pl-1">
              <RoughHighlight
                type="circle"
                tone="alert"
                strokeWidth={1.5}
                padding={[4, 9]}
                delayMs={520}
                triggerKey={`${profile.name}-${summary.penaltyAtSelectedMonths.lateFilingFine}`}
                show={summary.penaltyAtSelectedMonths.lateFilingFine > 0}
              >
                <NumberOdometer
                  value={formatNaira(summary.penaltyAtSelectedMonths.lateFilingFine)}
                  className="text-2xl font-extrabold text-[var(--alert)]"
                />
              </RoughHighlight>
            </div>
          </button>
        </div>
      </div>

      {/* Attached 1-Line Exception Strip (Zero Floating Alert Box) */}
      <div
        className={cn(
          "flex flex-col gap-2 border-t px-5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6",
          isProfTrap || isSmallZeroCit
            ? "border-[var(--alert-border)] bg-[var(--alert-soft)] text-[var(--alert)]"
            : "border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]"
        )}
      >
        <div className="flex items-center gap-2 font-semibold">
          {isProfTrap ? (
            <>
              <AlertOctagon className="h-3.5 w-3.5 shrink-0" />
              <span>
                {t.trapAlertPrefix}{" "}
                <strong className="font-num">
                  +{formatNaira(summary.company.professionalServicesTrapDelta)}
                </strong>{" "}
                {t.trapAlertMid}
              </span>
            </>
          ) : isSmallZeroCit ? (
            <>
              <AlertOctagon className="h-3.5 w-3.5 shrink-0" />
              <span>
                {t.zeroTaxAlertPrefix}{" "}
                <strong className="font-num">₦100,000+</strong> {t.zeroTaxAlertSuffix}
              </span>
            </>
          ) : (
            <>
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--brand)]" />
              <span>
                {t.shieldAlertPrefix}{" "}
                <strong className="font-num text-[var(--ink-primary)]">
                  {formatNaira(summary.excludedPersonalInflows)}
                </strong>{" "}
                {t.shieldAlertSuffix}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() =>
            onJumpTab(isProfTrap ? "simulator" : isSmallZeroCit ? "compliance" : "xray")
          }
          className={cn(
            "inline-flex shrink-0 cursor-pointer items-center gap-1 font-bold underline-offset-4 hover:underline",
            isProfTrap || isSmallZeroCit ? "text-[var(--alert)]" : "text-[var(--brand)]"
          )}
        >
          <span>
            {isProfTrap ? t.ctaTrap : isSmallZeroCit ? t.ctaPenalty : t.ctaXray}
          </span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
}
