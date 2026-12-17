"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Download, EyeOff, Share2, X } from "lucide-react";
import { KoboTaxLogo } from "@/components/KoboTaxLogo";
import { CheckmarkDraw } from "@/components/motion/CheckmarkDraw";
import { compactNaira, formatNaira } from "@/lib/format";
import type { AppLanguage } from "@/lib/i18n";
import type { AuditTaxSummary, TaxpayerProfile } from "@/lib/tax/nta2026";

interface ShareShieldCardModalProps {
  open: boolean;
  onClose: () => void;
  language: AppLanguage;
  profile: TaxpayerProfile;
  summary: AuditTaxSummary;
  onDownloaded?: () => void;
}

/**
 * Generates a crisp 1200x630 (X / Twitter OG ratio) Olive (#4F5330) & Bone (#EEE7D7) PNG card
 * directly via HTML5 Canvas with optional privacy amount masking.
 */
function renderShareCardPng(
  summary: AuditTaxSummary,
  hideAmounts: boolean,
  isPidgin: boolean
): string {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  // Bone background (#EEE7D7)
  ctx.fillStyle = "#EEE7D7";
  ctx.fillRect(0, 0, 1200, 630);

  // Subtle top Olive bar
  ctx.fillStyle = "#4F5330";
  ctx.fillRect(0, 0, 1200, 10);

  // Inner ivory card border
  ctx.fillStyle = "#F7F3E9";
  ctx.strokeStyle = "#D9CFB8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(48, 48, 1104, 534, 20);
  ctx.fill();
  ctx.stroke();

  // Brand Eyebrow
  ctx.fillStyle = "#4F5330";
  ctx.font = "700 22px system-ui, -apple-system, sans-serif";
  ctx.fillText("KOBOTAX · NRS SHIELD", 92, 112);

  ctx.fillStyle = "#866C32";
  ctx.font = "700 16px monospace";
  ctx.fillText("NIGERIA TAX ACT 2025 // 2026 AUDIT", 92, 142);

  // Main Headline
  ctx.fillStyle = "#202216";
  ctx.font = "800 58px system-ui, -apple-system, sans-serif";
  ctx.fillText(isPidgin ? "My inflow no be" : "My inflow is not", 92, 236);

  // Highlight bar behind "my income."
  ctx.fillStyle = "#E2E0CF";
  ctx.fillRect(88, 256, 360, 62);
  ctx.fillStyle = "#4F5330";
  ctx.font = "italic 800 58px Georgia, serif";
  ctx.fillText("my income.", 96, 304);

  // Myth savings line
  const savedDisplay = hideAmounts
    ? "a huge chunk in over-taxation"
    : formatNaira(
        summary.totalShieldedSavings > 0
          ? summary.totalShieldedSavings
          : summary.excludedPersonalInflows
      );

  ctx.fillStyle = "#4C4F3C";
  ctx.font = "500 24px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    `The "every transfer is taxed" myth would have`,
    92,
    382
  );
  ctx.fillText("exposed me to ", 92, 418);
  ctx.fillStyle = "#A83823";
  ctx.font = "800 24px monospace";
  ctx.fillText(`${savedDisplay}.`, 262, 418);

  // Footer note
  ctx.fillStyle = "#767862";
  ctx.font = "600 18px system-ui, -apple-system, sans-serif";
  ctx.fillText("Check your 2026 Nigerian tax before 31 Mar 2027 · #zurahack", 92, 526);

  // Right-side Audit Receipt Slip
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "#D9CFB8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(756, 94, 344, 442, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#4F5330";
  ctx.fillRect(756, 94, 344, 8);

  ctx.fillStyle = "#767862";
  ctx.font = "700 14px monospace";
  ctx.textAlign = "center";
  ctx.fillText("2026 TAX SHIELD RECEIPT", 928, 142);

  // Dashed divider
  ctx.strokeStyle = "#D9CFB8";
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(786, 162);
  ctx.lineTo(1070, 162);
  ctx.stroke();
  ctx.setLineDash([]);

  const drawRow = (label: string, val: string, y: number, color = "#202216") => {
    ctx.textAlign = "left";
    ctx.fillStyle = "#4C4F3C";
    ctx.font = "600 17px monospace";
    ctx.fillText(label, 786, y);
    ctx.textAlign = "right";
    ctx.fillStyle = color;
    ctx.font = "700 18px monospace";
    ctx.fillText(val, 1070, y);
  };

  drawRow(
    "TOTAL INFLOW",
    hideAmounts ? "₦•••,•••" : compactNaira(summary.bankRadar.totalInflows),
    210
  );
  drawRow(
    "SHIELDED",
    hideAmounts ? "Protected ✓" : `−${compactNaira(summary.excludedPersonalInflows)}`,
    254,
    "#4F5330"
  );
  drawRow(
    "TAXABLE",
    hideAmounts ? "Verified ✓" : compactNaira(summary.grossTaxableIncome),
    298
  );

  // Dashed divider
  ctx.strokeStyle = "#D9CFB8";
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(786, 328);
  ctx.lineTo(1070, 328);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.textAlign = "left";
  ctx.fillStyle = "#767862";
  ctx.font = "700 13px monospace";
  ctx.fillText("2026 ESTIMATED TAX", 786, 366);

  ctx.fillStyle = "#E2E0CF";
  ctx.fillRect(784, 380, 286, 56);
  ctx.fillStyle = "#4F5330";
  ctx.font = "800 34px monospace";
  ctx.fillText(
    hideAmounts ? "PRIVATE ✓" : compactNaira(summary.activeAnnualTax),
    798,
    420
  );

  // Crisp Decorative Audit Barcode
  ctx.fillStyle = "#202216";
  const bars = [3, 1, 4, 2, 1, 3, 2, 5, 1, 2, 3, 1, 4, 2, 2, 3, 1, 4, 1, 3, 2, 4, 1, 2, 3, 2, 1, 4];
  let bx = 790;
  for (let i = 0; i < bars.length; i++) {
    const w = bars[i] * 2.2;
    if (i % 2 === 0) ctx.fillRect(bx, 464, w, 40);
    bx += w + 4;
    if (bx > 1065) break;
  }

  return canvas.toDataURL("image/png");
}

export function ShareShieldCardModal({
  open,
  onClose,
  language,
  profile,
  summary,
  onDownloaded,
}: ShareShieldCardModalProps) {
  const isPidgin = language === "pidgin";
  const [hideAmounts, setHideAmounts] = useState(false);
  const [saved, setSaved] = useState(false);

  const shieldValue =
    summary.totalShieldedSavings > 0
      ? summary.totalShieldedSavings
      : summary.excludedPersonalInflows;

  const handleSavePng = () => {
    const dataUrl = renderShareCardPng(summary, hideAmounts, isPidgin);
    if (!dataUrl) return;
    const a = document.createElement("a");
    a.href = dataUrl;
    const slug = profile.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    a.download = `kobotax-2026-shield-card-${slug}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setSaved(true);
    onDownloaded?.();
    window.setTimeout(() => setSaved(false), 1800);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Preview your 2026 Tax Shield Share Card"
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
            className="w-full max-w-2xl overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Share2 className="h-4 w-4 text-[var(--brand)]" />
                <h2 className="text-sm font-extrabold text-[var(--ink-primary)] sm:text-base">
                  {isPidgin ? "Preview Your Share Card" : "Preview Your 2026 Shield Card"}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Share Card modal"
                className="cursor-pointer rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Live Card Preview */}
            <div className="p-5">
              <div className="overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-5 sm:p-6">
                <div className="grid grid-cols-1 items-center gap-5 sm:grid-cols-12">
                  {/* Left Narrative */}
                  <div className="sm:col-span-7">
                    <div className="flex items-center gap-2">
                      <KoboTaxLogo size={24} />
                      <span className="font-num text-[11px] font-bold tracking-wider text-[var(--brand)] uppercase">
                        KoboTax · NTA 2026
                      </span>
                    </div>

                    <h3 className="mt-4 text-2xl leading-[1.08] font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                      {isPidgin ? "My inflow no be" : "My inflow is not"}
                      <br />
                      <span className="font-editorial rounded bg-[var(--brand-soft)] px-1.5 font-normal italic text-[var(--brand)]">
                        my income.
                      </span>
                    </h3>

                    <p className="mt-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      The &ldquo;every transfer is taxed&rdquo; myth would have exposed me to{" "}
                      <strong className="font-num text-[var(--alert)]">
                        {hideAmounts ? "extra tax" : formatNaira(shieldValue)}
                      </strong>
                      .
                    </p>

                    <p className="font-num mt-4 text-[10.5px] font-semibold text-[var(--ink-muted)]">
                      Audited before 31 Mar 2027 · #zurahack
                    </p>
                  </div>

                  {/* Right Mini Receipt */}
                  <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 shadow-xs sm:col-span-5">
                    <p className="font-num border-b border-dashed border-[var(--border-strong)] pb-2 text-center text-[10px] font-bold tracking-widest text-[var(--ink-muted)] uppercase">
                      2026 TAX CHECK
                    </p>
                    <div className="font-num mt-3 space-y-1.5 text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-[var(--ink-muted)]">Inflow</span>
                        <span className="font-bold text-[var(--ink-primary)]">
                          {hideAmounts ? "₦•••,•••" : compactNaira(summary.bankRadar.totalInflows)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--ink-muted)]">Shielded</span>
                        <span className="font-bold text-[var(--brand)]">
                          {hideAmounts
                            ? "Protected ✓"
                            : `−${compactNaira(summary.excludedPersonalInflows)}`}
                        </span>
                      </div>
                      <div className="flex justify-between border-t border-dashed border-[var(--border-strong)] pt-2">
                        <span className="text-[var(--ink-muted)]">2026 Tax</span>
                        <span className="rounded bg-[var(--brand-soft)] px-1.5 font-extrabold text-[var(--brand)]">
                          {hideAmounts ? "Private ✓" : compactNaira(summary.activeAnnualTax)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Privacy Checkbox */}
              <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-[var(--ink-primary)]">
                <input
                  type="checkbox"
                  checked={hideAmounts}
                  onChange={(e) => setHideAmounts(e.target.checked)}
                  className="h-4 w-4 cursor-pointer accent-[var(--brand)]"
                />
                <EyeOff className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                <span>
                  {isPidgin
                    ? "Hide my exact Naira amounts for privacy"
                    : "Hide my exact amounts on the card"}
                </span>
              </label>

              {/* Save PNG CTA */}
              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 cursor-pointer rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                >
                  Close
                </button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={handleSavePng}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--brand)] px-4 text-xs font-bold text-[var(--on-brand)] transition hover:bg-[var(--brand-hover)]"
                >
                  {saved ? (
                    <>
                      <CheckmarkDraw size={15} className="text-[var(--on-brand)]" />
                      <span>PNG Saved</span>
                    </>
                  ) : (
                    <>
                      <Download className="h-3.5 w-3.5" />
                      <span>Save Card PNG</span>
                    </>
                  )}
                </motion.button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
