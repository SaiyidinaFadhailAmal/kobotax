"use client";

import { FileCheck2, MessageSquareText } from "lucide-react";
import { motion } from "motion/react";
import { KoboTaxLogo } from "@/components/KoboTaxLogo";
import { BankFanOut } from "@/components/motion/BankFanOut";
import { ThemeWipeToggle } from "@/components/motion/ThemeWipeToggle";
import { cn } from "@/lib/format";
import { UI_COPY, type AppLanguage } from "@/lib/i18n";

interface NavbarProps {
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  onOpenFilingPack: () => void;
  onOpenCopilot: () => void;
  activePersonaName: string;
}

/**
 * Pixel-Locked 3-Column Grid Navbar:
 * Switching EN <-> Pidgin causes 0.00px horizontal shift across logo, bank fan-out, and actions.
 */
export function Navbar({
  language,
  onChangeLanguage,
  onOpenFilingPack,
  onOpenCopilot,
  activePersonaName,
}: NavbarProps) {
  const t = UI_COPY[language].nav;

  return (
    <header className="no-print sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/90 backdrop-blur-xl">
      <div className="mx-auto grid h-16 max-w-6xl grid-cols-[1fr_auto] items-center gap-3 px-4 sm:px-6 lg:grid-cols-[1fr_auto_1fr] lg:px-8">
        {/* Left: Bespoke Emerald + Champagne Gold Logo */}
        <div className="flex min-w-0 items-center gap-2.5 justify-self-start">
          <KoboTaxLogo size={34} />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[16px] font-extrabold tracking-[-0.03em] text-[var(--ink-primary)]">
                KoboTax
              </span>
              <span className="font-num hidden border-l border-[var(--gold-border)] pl-2 text-[10px] font-bold tracking-[0.14em] text-[var(--gold)] uppercase sm:inline-block">
                NTA 2026
              </span>
            </div>
            <p className="truncate text-[11px] font-medium text-[var(--ink-muted)]">
              {activePersonaName}
            </p>
          </div>
        </div>

        {/* Center: Mathematically Centered Colorful Nigerian Bank Fan-Out */}
        <div className="hidden justify-self-center lg:block">
          <BankFanOut shortLabel={t.banksShort} hoverLabel={t.banksHover} />
        </div>

        {/* Right: Fixed-Width Action Controls (Zero Horizontal Jitter!) */}
        <div className="flex shrink-0 items-center gap-1.5 justify-self-end sm:gap-2">
          {/* Global EN <-> Pidgin Switcher */}
          <div
            role="group"
            aria-label="Switch website language between English and Nigerian Pidgin"
            className="relative inline-flex h-9 items-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5"
          >
            {(
              [
                { id: "en", label: "EN", w: "w-9" },
                { id: "pidgin", label: "Pidgin", w: "w-14" },
              ] as const
            ).map((opt) => {
              const active = language === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeLanguage(opt.id)}
                  className={cn(
                    "relative z-10 inline-flex h-7 cursor-pointer items-center justify-center rounded-full text-[11px] font-bold transition-colors",
                    opt.w,
                    active
                      ? "text-[var(--on-brand)]"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="global-lang-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 30 }}
                      className="absolute inset-0 -z-10 rounded-full bg-[var(--brand)]"
                    />
                  )}
                  {opt.label}
                </button>
              );
            })}
          </div>

          <ThemeWipeToggle />

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={onOpenCopilot}
            className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--brand)] hover:text-[var(--brand)] md:w-[104px]"
          >
            <MessageSquareText className="h-3.5 w-3.5 shrink-0 text-[var(--brand)]" />
            <span className="hidden whitespace-nowrap md:inline">{t.aiBtn}</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={onOpenFilingPack}
            className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[var(--brand)] px-3.5 text-xs font-bold text-[var(--on-brand)] transition-colors hover:bg-[var(--brand-hover)] sm:w-[122px]"
          >
            <FileCheck2 className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden whitespace-nowrap sm:inline">{t.exportBtn}</span>
            <span className="sm:hidden">{t.exportBtnMobile}</span>
          </motion.button>
        </div>
      </div>
    </header>
  );
}
