"use client";

import { RoughHighlight } from "@/components/motion/RoughHighlight";
import type { AppLanguage } from "@/lib/i18n";

interface HowAndMythsSectionProps {
  language: AppLanguage;
}

const STEPS = {
  en: [
    {
      num: "01",
      title: "Drop statement or paste alerts",
      desc: "Upload GTB, Kuda, OPay, Moniepoint, or Grey CSV/PDF — or paste SMS credit alerts. Zero database storage.",
    },
    {
      num: "02",
      title: "Separate income from noise",
      desc: "Nigerian rules + Gemini AI flag family upkeep, Ajo/Esusu, and self-transfers. Flip any row or bulk sender live.",
    },
    {
      num: "03",
      title: "Export NRS Audit Shield Pack",
      desc: "Deterministic 2026 NTA calculation, Rent Relief, CIT trap radar, Pidgin Copilot, and printable SIRS/NRS schedule.",
    },
  ],
  pidgin: [
    {
      num: "01",
      title: "Drop statement or paste alert",
      desc: "Upload GTB, Kuda, OPay, Moniepoint, or Grey file — or paste SMS alerts directly. Nothing dey save for server.",
    },
    {
      num: "02",
      title: "Separate real income from noise",
      desc: "Our rules + AI remove Mummy upkeep, Ajo & self-transfers sharp-sharp. You fit change any line or sender in 1 click.",
    },
    {
      num: "03",
      title: "Download NRS Audit Pack",
      desc: "Exact 2026 NTA calculation, Rent Relief, CIT trap check, Pidgin AI guide, plus clean PDF/CSV ready for filing.",
    },
  ],
};

const MYTHS = {
  en: [
    {
      myth: "Every transfer into my bank account gets taxed",
      fact: "Only actual income (salary, client work, business profit) is taxed. Family upkeep, Ajo/Esusu payouts, loans, and transfers between your own accounts are NOT taxable.",
      cite: "Nigeria Tax Act 2025",
    },
    {
      myth: "₦25M bank inflow turns me into a taxed company",
      fact: "₦25M cumulative inflows/outflows is a bank-reporting threshold to NRS for individuals — it does not make you pay 30% company tax. Keeping an Excluded Transfers Log protects you.",
      cite: "NTAA 2025 · Bank Reporting",
    },
    {
      myth: "0% small companies don't need to file anything",
      fact: "Even at ₦0 tax, missing annual Nil Returns attracts ₦100,000 in Month 1 + ₦50,000 every extra month. Also note: Professional Services LLCs are excluded from 0% CIT.",
      cite: "NTAA 2025 · Section 101",
    },
    {
      myth: "The 25% top bracket taxes my whole annual salary",
      fact: "Nigeria's 2026 PIT is progressive: your first ₦800,000 is always 0%, the next ₦2.2M is 15%, and 25% only touches chargeable income above ₦50,000,000.",
      cite: "NTA 2025 · 6-Band PIT",
    },
  ],
  pidgin: [
    {
      myth: "Every transfer wey enter my account go chop tax",
      fact: "Na only real work or business income dey get tax. Family upkeep, Ajo/Esusu, loan payback, and transfer between your own accounts NO be taxable income.",
      cite: "Nigeria Tax Act 2025",
    },
    {
      myth: "Once ₦25M enter account, I go pay company tax",
      fact: "₦25M na just threshold where bank dey report flow to NRS — e no mean say you be company. Just separate personal transfers with KoboTax Excluded Log.",
      cite: "NTAA 2025 · Bank Reporting",
    },
    {
      myth: "If my tax na ₦0, I no need to file return",
      fact: "Even if your tax na ₦0, if you no file Nil Return on time, NTAA Sec. 101 fine na ₦100,000 first month + ₦50k every month! And consulting LLCs no dey get 0% CIT.",
      cite: "NTAA 2025 · Section 101",
    },
    {
      myth: "25% tax go chop all my money from top to bottom",
      fact: "No! 2026 PIT na step-by-step: your first ₦800k na 0% free, next ₦2.2M na 15%, and 25% only touch money wey pass ₦50,000,000.",
      cite: "NTA 2025 · 6-Band PIT",
    },
  ],
};

export function HowAndMythsSection({ language }: HowAndMythsSectionProps) {
  const isPidgin = language === "pidgin";
  const steps = STEPS[language];
  const myths = MYTHS[language];

  return (
    <div className="no-print space-y-6 pt-4">
      {/* #how — 3-Step Swiss Architectural Band */}
      <section
        id="how"
        aria-label="How KoboTax works"
        className="editorial-sheet overflow-hidden rounded-xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-3.5 sm:px-6">
          <h2 className="text-sm font-extrabold tracking-[-0.01em] text-[var(--ink-primary)] sm:text-base">
            {isPidgin ? "How KoboTax Dey Work" : "How KoboTax Works"}
          </h2>
          <span className="font-num text-[10.5px] font-bold tracking-[0.12em] text-[var(--gold)] uppercase">
            3 STEPS · BROWSER-FIRST
          </span>
        </div>

        <div className="grid grid-cols-1 divide-y divide-[var(--border-hairline)] md:grid-cols-3 md:divide-x md:divide-y-0">
          {steps.map((step) => (
            <div key={step.num} className="p-5 sm:p-6">
              <span className="font-num text-xs font-extrabold text-[var(--gold)]">
                {step.num}
              </span>
              <h3 className="mt-2 text-sm font-extrabold text-[var(--ink-primary)]">
                {step.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* #myths — 2026 Nigeria Tax Myths Debunked with Rough Notation Strike-Throughs */}
      <section
        id="myths"
        aria-label="2026 Nigerian Tax Myths vs Facts"
        className="editorial-sheet overflow-hidden rounded-xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-3.5 sm:px-6">
          <h2 className="text-sm font-extrabold tracking-[-0.01em] text-[var(--ink-primary)] sm:text-base">
            {isPidgin ? "2026 Tax Toris: Myth vs Fact" : "2026 Tax Act: Myth vs. Fact"}
          </h2>
          <span className="font-num text-[10.5px] font-bold tracking-[0.12em] text-[var(--brand)] uppercase">
            NTA 2025 · CITED
          </span>
        </div>

        <div className="grid grid-cols-1 divide-y divide-[var(--border-hairline)] md:grid-cols-2 md:divide-x">
          {myths.map((item, idx) => (
            <div key={idx} className="p-5 sm:p-6">
              <div className="text-xs font-bold text-[var(--ink-muted)]">
                <RoughHighlight
                  type="strike-through"
                  tone="alert"
                  strokeWidth={1.6}
                  delayMs={200 + idx * 120}
                  triggerKey={`${language}-${idx}`}
                >
                  <span>&ldquo;{item.myth}&rdquo;</span>
                </RoughHighlight>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-[var(--ink-primary)]">
                {item.fact}
              </p>
              <span className="font-num mt-2.5 inline-block text-[10px] font-bold tracking-wider text-[var(--gold)] uppercase">
                {item.cite}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
