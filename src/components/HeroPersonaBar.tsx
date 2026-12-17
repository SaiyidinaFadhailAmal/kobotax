"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  CalendarClock,
  ClipboardPaste,
  Download,
  Loader2,
  UploadCloud,
} from "lucide-react";
import { HeroInteractiveSlip } from "@/components/HeroInteractiveSlip";
import { CheckmarkDraw } from "@/components/motion/CheckmarkDraw";
import { KoboLottie } from "@/components/motion/KoboLottie";
import { RoughHighlight } from "@/components/motion/RoughHighlight";
import { TextDecode } from "@/components/motion/TextDecode";
import { VantaHeroBackdrop } from "@/components/motion/VantaHeroBackdrop";
import {
  SAMPLE_PERSONAS,
  generateSampleCsvContent,
  type SamplePersona,
} from "@/lib/fixtures/samplePersonas";
import { cn } from "@/lib/format";
import { UI_COPY, type AppLanguage } from "@/lib/i18n";

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface HeroPersonaBarProps {
  language: AppLanguage;
  activePersonaId: string | null;
  onSelectPersona: (persona: SamplePersona) => void;
  onUploadCsvText: (csvText: string, fileName: string) => Promise<void>;
  onUploadBinaryFile: (base64: string, mimeType: string, fileName: string) => Promise<void>;
  onOpenPasteAlerts: () => void;
  isAuditing: boolean;
  auditSource: "gemini" | "deterministic-fallback" | null;
  auditNotice: string | null;
  uploadedFileName: string | null;
}

export function HeroPersonaBar({
  language,
  activePersonaId,
  onSelectPersona,
  onUploadCsvText,
  onUploadBinaryFile,
  onOpenPasteAlerts,
  isAuditing,
  auditSource,
  auditNotice,
  uploadedFileName,
}: HeroPersonaBarProps) {
  const t = UI_COPY[language].hero;
  const heroRef = useRef<HTMLElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [downloadedSample, setDownloadedSample] = useState(false);

  // Live dynamic countdown to Nigeria's first NTA 2025 personal return due date (31 Mar 2027)
  // Computed in useEffect so Next.js 16 Cache Components prerender stays 100% deterministic.
  const [daysToFilingDeadline, setDaysToFilingDeadline] = useState<number>(104);

  useEffect(() => {
    const due = new Date("2027-03-31T23:59:59+01:00").getTime();
    const diff = Math.ceil((due - Date.now()) / (1000 * 60 * 60 * 24));
    setDaysToFilingDeadline(Math.max(0, diff));
  }, []);

  // GSAP Masked Headline Reveal (Reel 2 #5) + Subtle Parallax on Lagos Bridge Lithograph
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
        tl.fromTo(
          ".hero-eyebrow",
          { y: 10, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.4, clearProps: "transform,opacity" }
        )
          .fromTo(
            ".hero-mask-line",
            { yPercent: 112 },
            { yPercent: 0, duration: 0.72, stagger: 0.08, clearProps: "transform" },
            "-=0.22"
          )
          .fromTo(
            ".hero-subline",
            { y: 10, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.42, clearProps: "transform,opacity" },
            "-=0.42"
          )
          .fromTo(
            ".hero-slip-wrap, .hero-rail",
            { y: 14, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.5,
              stagger: 0.08,
              clearProps: "transform,opacity",
            },
            "-=0.3"
          );

        gsap.to(".hero-bg-parallax", {
          yPercent: 10,
          ease: "none",
          scrollTrigger: {
            trigger: heroRef.current,
            start: "top top",
            end: "bottom top",
            scrub: 0.6,
          },
        });
      });

      return () => mm.revert();
    },
    { scope: heroRef }
  );

  const handleFile = async (file: File) => {
    setUploadError(null);
    const lower = file.name.toLowerCase();

    if (lower.endsWith(".csv") || file.type === "text/csv") {
      const text = await file.text();
      await onUploadCsvText(text, file.name);
      return;
    }

    if (
      file.type === "application/pdf" ||
      file.type.startsWith("image/") ||
      lower.endsWith(".pdf") ||
      lower.endsWith(".png") ||
      lower.endsWith(".jpg") ||
      lower.endsWith(".jpeg") ||
      lower.endsWith(".webp")
    ) {
      if (file.size > 6 * 1024 * 1024) {
        setUploadError("Please upload a PDF or screenshot under 6 MB.");
        return;
      }
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = "";
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64 = btoa(binary);
      const mimeType =
        file.type || (lower.endsWith(".pdf") ? "application/pdf" : "image/png");
      await onUploadBinaryFile(base64, mimeType, file.name);
      return;
    }

    setUploadError("Supported: CSV bank export, PDF statement, or PNG/JPG screenshot.");
  };

  const handleDownloadSampleCsv = (e: React.MouseEvent) => {
    e.stopPropagation();
    const csv = generateSampleCsvContent();
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "kobotax-sample-nigerian-statement-2026.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setDownloadedSample(true);
    window.setTimeout(() => setDownloadedSample(false), 1800);
  };

  const eyebrowText = isAuditing
    ? t.eyebrowScanning
    : auditSource === "gemini"
    ? t.eyebrowGemini
    : t.eyebrowDefault;

  return (
    <section
      ref={heroRef}
      className="no-print relative overflow-hidden border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
    >
      {/* WebGL Vanta.js Olive & Bone Atmospheric Mist */}
      <VantaHeroBackdrop />

      {/* Subtle architectural drafting grid */}
      <div
        aria-hidden="true"
        className="hero-bg-parallax bg-architectural-grid pointer-events-none absolute inset-0"
      />

      {/* Pixel-Locked Lagos Lekki-Ikoyi Link Bridge Lithograph (Olive & Bone Harmonized) */}
      <div
        aria-hidden="true"
        className="hero-bg-parallax hero-lithograph-mask pointer-events-none absolute inset-y-0 right-0 hidden w-full overflow-hidden md:block"
      >
        <img
          src="/images/hero-lagos-light.jpg"
          alt=""
          className="hero-art-light h-full w-full object-cover object-[88%_28%] opacity-75 mix-blend-multiply"
        />
        <img
          src="/images/hero-lagos-dark.jpg?v=2"
          alt=""
          className="hero-art-dark h-full w-full object-cover object-[88%_28%] opacity-80 mix-blend-screen"
        />
        <div
          className="absolute inset-x-0 bottom-0 h-20"
          style={{
            background: "linear-gradient(to bottom, transparent 0%, var(--bg-canvas) 95%)",
          }}
        />
      </div>

      <div
        aria-hidden="true"
        className="bg-paper-grain pointer-events-none absolute inset-0"
      />

      <div className="relative mx-auto max-w-6xl px-4 pt-6 pb-6 sm:px-6 lg:px-8 lg:pt-8 lg:pb-7">
        {/* 2-Column Editorial Hero: Left Narrative + Right Interactive Live Stamp Check */}
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Left Column (7 cols) */}
          <div className="lg:col-span-7">
            {/* Live Filing Countdown + Lottie Eyebrow */}
            <div className="hero-eyebrow flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--gold-border)] bg-[var(--gold-soft)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--gold)]">
                <CalendarClock className="h-3 w-3" />
                <span className="font-num">{daysToFilingDeadline}d</span>
                <span>
                  {language === "pidgin"
                    ? "remain · File by 31 Mar 2027"
                    : "left · 2026 filing due 31 Mar 2027"}
                </span>
              </span>

              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold tracking-[0.12em] text-[var(--brand)] uppercase">
                <KoboLottie variant="shield-pulse" size={18} />
                <TextDecode text={eyebrowText} />
              </span>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={language}
                initial={{ opacity: 0, filter: "blur(3px)" }}
                animate={{ opacity: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, filter: "blur(3px)" }}
                transition={{ duration: 0.18 }}
              >
                <h1 className="mt-3 text-[34px] leading-[1.05] font-extrabold tracking-[-0.035em] text-[var(--ink-primary)] sm:text-[44px] lg:text-[48px]">
                  <span className="block overflow-hidden pb-0.5">
                    <span className="hero-mask-line block">{t.headlineLine1}</span>
                  </span>
                  <span className="block pb-1.5">
                    <span className="hero-mask-line inline-block">
                      <RoughHighlight
                        type="underline"
                        tone="brand"
                        strokeWidth={2.2}
                        padding={2}
                        delayMs={480}
                        triggerKey={language}
                      >
                        <span className="font-editorial pr-1 text-[1.16em] font-normal italic tracking-[-0.01em] text-[var(--brand)]">
                          {t.headlineAccent}
                        </span>
                      </RoughHighlight>
                    </span>
                  </span>
                </h1>

                <p className="hero-subline mt-3 min-h-[44px] max-w-lg text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-[15px]">
                  {t.subline}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* 3 Key 2026 NTA Anchor Facts (Clean Typographic Bar — Zero Heavy Cards) */}
            <div className="hero-subline mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--border-hairline)] pt-3 text-[11px] text-[var(--ink-secondary)]">
              <span>
                <strong className="font-num font-extrabold text-[var(--ink-primary)]">
                  1 Jan 2026
                </strong>{" "}
                {language === "pidgin" ? "law start" : "NTA in force"}
              </span>
              <span className="text-[var(--border-strong)]">·</span>
              <span>
                <strong className="font-num font-extrabold text-[var(--brand)]">
                  ₦800,000
                </strong>{" "}
                {language === "pidgin" ? "first slice 0% tax" : "first slice @ 0%"}
              </span>
              <span className="text-[var(--border-strong)]">·</span>
              <span>
                <strong className="font-num font-extrabold text-[var(--alert)]">
                  ₦100k/mo
                </strong>{" "}
                {language === "pidgin" ? "late filing fine" : "NTAA Sec. 101 fine"}
              </span>
            </div>
          </div>

          {/* Right Column (5 cols): Interactive Live Inflow Stamp Check (ATM WetinIOwe!) */}
          <div className="hero-slip-wrap lg:col-span-5">
            <HeroInteractiveSlip language={language} />
          </div>
        </div>

        {/* Clean Single-Row Swiss Architectural Profile + Upload / Paste Alerts Rail */}
        <div className="hero-rail mt-6">
          <div className="mb-2 flex items-center text-[10.5px] font-bold tracking-[0.12em] text-[var(--ink-muted)] uppercase">
            <span>{t.selectProfile}</span>
          </div>

          <div className="editorial-sheet grid grid-cols-1 divide-y divide-[var(--border-hairline)] overflow-hidden rounded-xl md:grid-cols-12 md:divide-x md:divide-y-0">
            {SAMPLE_PERSONAS.map((persona, index) => {
              const localized = t.personaMeta[persona.id] ?? {
                shortName: persona.shortName,
                tag: persona.badge,
                metric: persona.highlightStat,
              };
              const isActive = activePersonaId === persona.id;
              const isAlert = persona.id === "chidinma-agency" || persona.id === "bello-sme";

              return (
                <button
                  key={persona.id}
                  type="button"
                  onClick={() => onSelectPersona(persona)}
                  className={cn(
                    "group relative flex cursor-pointer flex-col justify-between px-4 py-3.5 text-left transition-colors md:col-span-3",
                    isActive
                      ? "bg-[var(--brand-soft)]/55"
                      : "bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]/55"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="active-profile-bar"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-x-0 top-0 h-[2.5px] bg-[var(--brand)]"
                    />
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <span className="font-num text-[10.5px] font-bold text-[var(--gold)]">
                      0{index + 1}
                    </span>
                    <span
                      className={cn(
                        "whitespace-nowrap text-[10.5px] font-bold",
                        isAlert ? "text-[var(--alert)]" : "text-[var(--brand)]"
                      )}
                    >
                      {localized.tag}
                    </span>
                  </div>

                  <div className="mt-2">
                    <p className="truncate text-[13.5px] font-bold tracking-[-0.01em] text-[var(--ink-primary)]">
                      {localized.shortName}
                    </p>
                    <p className="font-num mt-0.5 truncate text-[11px] text-[var(--ink-secondary)]">
                      {localized.metric}
                    </p>
                  </div>
                </button>
              );
            })}

            {/* 4th Cell: Upload Statement + Paste SMS/Email Bank Alerts */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) void handleFile(file);
              }}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={cn(
                "flex cursor-pointer flex-col justify-between px-4 py-3.5 transition-colors md:col-span-3",
                isDragging
                  ? "bg-[var(--brand-soft)]"
                  : "bg-[var(--bg-elevated)] hover:bg-[var(--brand-soft)]/45"
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.pdf,image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFile(file);
                  e.target.value = "";
                }}
              />

              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-bold text-[var(--brand)]">
                  {isAuditing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <UploadCloud className="h-3.5 w-3.5" />
                  )}
                  <span>{t.browse}</span>
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenPasteAlerts();
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded border border-[var(--brand-border)] bg-[var(--brand-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--brand)] transition hover:bg-[var(--brand)] hover:text-[var(--on-brand)]"
                  >
                    <ClipboardPaste className="h-2.5 w-2.5" />
                    <span>{language === "pidgin" ? "Paste Alert" : "Paste Alerts"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadSampleCsv}
                    className="inline-flex cursor-pointer items-center gap-0.5 whitespace-nowrap text-[10px] font-semibold text-[var(--gold)] underline-offset-4 hover:underline"
                    title="Download Sample Nigerian Statement CSV"
                  >
                    {downloadedSample ? (
                      <CheckmarkDraw size={11} className="text-[var(--brand)]" />
                    ) : (
                      <Download className="h-3 w-3" />
                    )}
                    <span>CSV</span>
                  </button>
                </div>
              </div>

              <div className="mt-2">
                <p className="truncate text-[13px] font-bold text-[var(--ink-primary)]">
                  {uploadedFileName
                    ? `${t.uploadLoadedPrefix} ${uploadedFileName}`
                    : t.uploadLabel}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-[var(--ink-muted)]">
                  {t.privacyNote}
                </p>
              </div>
            </div>
          </div>
        </div>

        {(uploadError || auditNotice) && (
          <div
            className={cn(
              "mt-3 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium",
              uploadError
                ? "border-[var(--alert-border)] bg-[var(--alert-soft)] text-[var(--alert)]"
                : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
            )}
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>{uploadError ?? auditNotice}</span>
          </div>
        )}
      </div>
    </section>
  );
}
