"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  DollarSign,
  Home,
  ShieldAlert,
  User,
} from "lucide-react";
import { compactNaira, cn, formatNaira, formatPercent } from "@/lib/format";
import { UI_COPY, type AppLanguage } from "@/lib/i18n";
import {
  NTA_2026_CONSTANTS,
  type AuditTaxSummary,
  type EntityType,
  type TaxpayerProfile,
} from "@/lib/tax/nta2026";

interface BandBreakdownChartProps {
  language: AppLanguage;
  profile: TaxpayerProfile;
  summary: AuditTaxSummary;
  onUpdateProfile: (patch: Partial<TaxpayerProfile>) => void;
}

const BAND_TONES = [
  "bg-[var(--brand)]/20",
  "bg-[var(--brand)]/45",
  "bg-[var(--brand)]/72",
  "bg-[var(--brand)]",
  "bg-[var(--alert)]/70",
  "bg-[var(--alert)]",
];

export function BandBreakdownChart({
  language,
  profile,
  summary,
  onUpdateProfile,
}: BandBreakdownChartProps) {
  const t = UI_COPY[language].simulator;
  const isIndividual = profile.entityType === "individual";

  const setEntityType = (entityType: EntityType) => {
    onUpdateProfile({ entityType });
  };

  return (
    <section
      aria-label="2026 NTA Progressive Band Simulator"
      className="no-print editorial-sheet overflow-hidden rounded-xl"
    >
      {/* Clean Header Bar */}
      <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 className="text-base font-extrabold tracking-[-0.02em] text-[var(--ink-primary)]">
            {t.title}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">{t.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Shared-Element Entity Switch */}
          <div className="relative inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5">
            {(
              [
                { id: "individual", label: t.individualPit, Icon: User },
                { id: "company", label: t.companyCit, Icon: Building2 },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = profile.entityType === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setEntityType(id)}
                  className={cn(
                    "relative z-10 inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-colors",
                    active ? "text-[var(--on-brand)]" : "text-[var(--ink-secondary)]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="entity-mode-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 -z-10 rounded-md bg-[var(--brand)]"
                    />
                  )}
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* FX Rate Inline Input */}
          <div className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1">
            <DollarSign className="h-3.5 w-3.5 text-[var(--brand)]" />
            <label htmlFor="fx-rate-input" className="text-[11px] font-semibold text-[var(--ink-muted)]">
              FX
            </label>
            <span className="font-num text-xs font-bold text-[var(--ink-primary)]">₦</span>
            <input
              id="fx-rate-input"
              type="number"
              min={500}
              max={5000}
              step={10}
              value={profile.fxRateUsdToNgn}
              onChange={(e) => {
                const val = Number.parseFloat(e.target.value);
                if (Number.isFinite(val) && val >= 100) {
                  onUpdateProfile({ fxRateUsdToNgn: val });
                }
              }}
              className="font-num w-14 rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-right text-xs font-bold text-[var(--ink-primary)] ring-1 ring-[var(--border-hairline)] focus:ring-[var(--brand)] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Ruled 2-Column Split (Zero Nested Card Clutter!) */}
      <AnimatePresence mode="wait" initial={false}>
        {isIndividual ? (
          <motion.div
            key="individual-mode"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="grid grid-cols-1 divide-y divide-[var(--border-hairline)] lg:grid-cols-12 lg:divide-x lg:divide-y-0"
          >
            {/* Left: 6-Band Hairline Table */}
            <div className="divide-y divide-[var(--border-hairline)] lg:col-span-7">
              {summary.individual.bands.map((band) => {
                const isActive = band.taxableInBand > 0;
                return (
                  <div
                    key={band.band}
                    className={cn(
                      "px-5 py-3.5 sm:px-6",
                      !isActive && "opacity-40"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            "h-2 w-2 shrink-0 rounded-full",
                            BAND_TONES[band.band - 1]
                          )}
                        />
                        <span className="font-num font-bold text-[var(--ink-primary)]">
                          {band.shortLabel}
                        </span>
                        <span className="font-num rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10.5px] font-bold text-[var(--ink-secondary)]">
                          {Math.round(band.rate * 100)}%
                        </span>
                      </div>

                      <div className="flex items-center gap-4">
                        <span className="font-num hidden text-[11px] text-[var(--ink-muted)] sm:inline">
                          {formatNaira(band.taxableInBand)}
                        </span>
                        <span className="font-num min-w-[92px] text-right font-extrabold text-[var(--ink-primary)]">
                          {formatNaira(band.taxInBand)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                      <motion.div
                        initial={false}
                        animate={{
                          width: `${isActive ? Math.max(4, band.utilizationPercent) : 0}%`,
                        }}
                        transition={{ type: "spring", stiffness: 200, damping: 28 }}
                        className={cn("h-full rounded-full", BAND_TONES[band.band - 1])}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right: Hairline-Separated Controls */}
            <div className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-elevated)] lg:col-span-5">
              {/* Rent Relief Control */}
              <div className="space-y-3 p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Home className="h-4 w-4 text-[var(--brand)]" />
                    <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                      {t.rentTitle}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpdateProfile({ isTenant: !profile.isTenant })}
                    className={cn(
                      "cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold transition",
                      profile.isTenant
                        ? "bg-[var(--brand)] text-[var(--on-brand)]"
                        : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-muted)]"
                    )}
                  >
                    {profile.isTenant ? t.tenant : t.owner}
                  </button>
                </div>

                <div>
                  <div className="flex items-baseline justify-between">
                    <label htmlFor="rent-slider" className="text-xs text-[var(--ink-secondary)]">
                      {t.annualRent}
                    </label>
                    <span className="font-num text-sm font-extrabold text-[var(--ink-primary)]">
                      {formatNaira(profile.annualRentPaidNgn)}
                    </span>
                  </div>
                  <input
                    id="rent-slider"
                    type="range"
                    min={0}
                    max={6_000_000}
                    step={100_000}
                    disabled={!profile.isTenant}
                    value={Math.min(6_000_000, profile.annualRentPaidNgn)}
                    onChange={(e) =>
                      onUpdateProfile({ annualRentPaidNgn: Number(e.target.value) })
                    }
                    className="kobo-slider mt-2.5 w-full disabled:opacity-40"
                  />
                  <div className="font-num mt-1 flex justify-between text-[10px] text-[var(--ink-muted)]">
                    <span>₦0</span>
                    <span>₦2.5M cap</span>
                    <span>₦6M</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--ink-secondary)]">{t.taxSaved}</span>
                  <span className="font-num font-extrabold text-[var(--brand)]">
                    −{formatNaira(summary.individual.taxSavedByRentRelief)}
                  </span>
                </div>
              </div>

              {/* Statutory Inputs */}
              <div className="grid grid-cols-2 gap-3 p-5 sm:px-6">
                <div>
                  <label
                    htmlFor="pension-input"
                    className="block text-[11px] font-semibold text-[var(--ink-muted)]"
                  >
                    Pension RSA (₦)
                  </label>
                  <input
                    id="pension-input"
                    type="number"
                    min={0}
                    step={50_000}
                    value={profile.pensionContributionNgn}
                    onChange={(e) =>
                      onUpdateProfile({
                        pensionContributionNgn: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="font-num mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--ink-primary)] focus:border-[var(--brand)] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="nhf-input"
                    className="block text-[11px] font-semibold text-[var(--ink-muted)]"
                  >
                    NHF / NHIS (₦)
                  </label>
                  <input
                    id="nhf-input"
                    type="number"
                    min={0}
                    step={25_000}
                    value={profile.nhfContributionNgn}
                    onChange={(e) =>
                      onUpdateProfile({
                        nhfContributionNgn: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="font-num mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--ink-primary)] focus:border-[var(--brand)] focus:outline-none"
                  />
                </div>
              </div>

              {/* Clean Waterfall Ledger */}
              <div className="space-y-1.5 p-5 text-xs sm:px-6">
                <div className="flex justify-between text-[var(--ink-secondary)]">
                  <span>{t.grossTaxable}</span>
                  <span className="font-num font-bold text-[var(--ink-primary)]">
                    {formatNaira(summary.individual.grossTaxableIncome)}
                  </span>
                </div>
                <div className="flex justify-between text-[var(--ink-secondary)]">
                  <span>{t.workDeductions}</span>
                  <span className="font-num font-semibold text-[var(--brand)]">
                    −{formatNaira(summary.individual.deductibleBusinessExpenses)}
                  </span>
                </div>
                <div className="flex justify-between text-[var(--ink-secondary)]">
                  <span>{t.rentStatutory}</span>
                  <span className="font-num font-semibold text-[var(--brand)]">
                    −
                    {formatNaira(
                      summary.individual.statutoryDeductions + summary.individual.rentRelief
                    )}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[var(--border-hairline)] pt-2 font-extrabold text-[var(--ink-primary)]">
                  <span>{t.chargeable}</span>
                  <span className="font-num">
                    {formatNaira(summary.individual.chargeableIncome)}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="company-mode"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="grid grid-cols-1 divide-y divide-[var(--border-hairline)] lg:grid-cols-12 lg:divide-x lg:divide-y-0"
          >
            {/* Left: CIT Status + Ruled 4-Cell Strip */}
            <div className="divide-y divide-[var(--border-hairline)] lg:col-span-7">
              <div
                className={cn(
                  "flex items-start gap-3 p-5 sm:p-6",
                  summary.company.tier === "standard_corporate" ||
                    summary.company.tier === "gazette_advisory"
                    ? "bg-[var(--alert-soft)] text-[var(--alert)]"
                    : "bg-[var(--brand-soft)] text-[var(--brand)]"
                )}
              >
                {summary.company.tier === "standard_corporate" ? (
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
                ) : summary.company.tier === "gazette_advisory" ? (
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                )}
                <div className="text-xs leading-relaxed">
                  <p className="font-extrabold">
                    {summary.company.tier === "standard_corporate"
                      ? t.citStandardHeadline
                      : summary.company.tier === "gazette_advisory"
                      ? t.citGazetteHeadline
                      : t.citSafeHeadline}
                  </p>
                  <p className="mt-0.5 opacity-90">
                    {summary.company.tier === "standard_corporate"
                      ? summary.company.disqualifiedReasons[0]
                      : summary.company.tier === "gazette_advisory"
                      ? `VAT required > ₦50M · Contingent 34%: ${formatNaira(summary.company.gazetteContingentExposure)}`
                      : t.citSafeDesc}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 divide-x divide-y divide-[var(--border-hairline)] sm:grid-cols-4 sm:divide-y-0">
                {[
                  {
                    label: "Profit",
                    value: compactNaira(summary.company.assessableProfit),
                  },
                  {
                    label: `CIT (${Math.round(summary.company.citRate * 100)}%)`,
                    value: formatNaira(summary.company.citAmount),
                  },
                  {
                    label: `Dev Levy (${Math.round(summary.company.devLevyRate * 100)}%)`,
                    value: formatNaira(summary.company.developmentLevy),
                  },
                  {
                    label: "Eff. Rate",
                    value: formatPercent(summary.company.effectiveRate),
                  },
                ].map((tile) => (
                  <div key={tile.label} className="p-4 sm:p-5">
                    <p className="text-[11px] font-semibold text-[var(--ink-muted)]">
                      {tile.label}
                    </p>
                    <p className="font-num mt-1.5 text-sm font-extrabold text-[var(--ink-primary)] sm:text-base">
                      {tile.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Professional Services Trap + Fixed Assets */}
            <div className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-elevated)] lg:col-span-5">
              <div className="flex items-center justify-between gap-3 p-5 sm:p-6">
                <div>
                  <h3 className="text-xs font-extrabold text-[var(--ink-primary)]">
                    {t.profServicesTitle}
                  </h3>
                  <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                    {t.profServicesDesc}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-label="Toggle Professional Services status"
                  aria-checked={profile.isProfessionalServices}
                  onClick={() =>
                    onUpdateProfile({
                      isProfessionalServices: !profile.isProfessionalServices,
                    })
                  }
                  className={cn(
                    "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full p-0.5 transition-colors",
                    profile.isProfessionalServices
                      ? "bg-[var(--alert)]"
                      : "bg-[var(--border-strong)]"
                  )}
                >
                  <motion.span
                    layout
                    transition={{ type: "spring", stiffness: 450, damping: 28 }}
                    className={cn(
                      "block h-5 w-5 rounded-full bg-white shadow-xs",
                      profile.isProfessionalServices && "ml-auto"
                    )}
                  />
                </button>
              </div>

              <div className="p-5 sm:p-6">
                <div className="flex items-baseline justify-between">
                  <label
                    htmlFor="fixed-assets-slider"
                    className="text-xs font-bold text-[var(--ink-primary)]"
                  >
                    {t.fixedAssets}
                  </label>
                  <span
                    className={cn(
                      "font-num text-xs font-extrabold",
                      profile.fixedAssetsNgn > NTA_2026_CONSTANTS.SMALL_COMPANY_FIXED_ASSETS_CAP
                        ? "text-[var(--alert)]"
                        : "text-[var(--ink-primary)]"
                    )}
                  >
                    {formatNaira(profile.fixedAssetsNgn)}
                  </span>
                </div>
                <input
                  id="fixed-assets-slider"
                  type="range"
                  min={0}
                  max={300_000_000}
                  step={5_000_000}
                  value={Math.min(300_000_000, profile.fixedAssetsNgn)}
                  onChange={(e) =>
                    onUpdateProfile({ fixedAssetsNgn: Number(e.target.value) })
                  }
                  className="kobo-slider mt-2.5 w-full"
                />
                <div className="font-num mt-1 flex justify-between text-[10px] text-[var(--ink-muted)]">
                  <span>₦0</span>
                  <span>₦250M Cap</span>
                  <span>₦300M</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
