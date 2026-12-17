# KoboTax (NRS Shield) 🛡️🇳🇬

**AI Tax Copilot & Bank-Statement Auditor for Nigeria's 2026 Tax Act (NTA 2025 / NTAA 2025 / NRS)**  
Built for **Zura Hack: Beta Edition** — Track: `Fintech and payments` (`#zurahack` `@zura_hack`).

- **Live App:** https://kobotax.vercel.app
- **Public Repository:** https://github.com/SaiyidinaFadhailAmal/kobotax

---

## Why KoboTax? (The December 2026 Nigerian Reality)

January 1, 2026 ushered in the **Nigeria Tax Act (NTA) 2025**, the **Nigeria Tax Administration Act (NTAA) 2025**, and the **Nigeria Revenue Service (NRS)**. As millions of Nigerian remote developers, freelancers, and SMEs close their first full tax year under the new law, they face three urgent risks:

1. **Mixed Bank Accounts (Over-Taxation Risk):** Personal inflows inside GTBank, Kuda, OPay, Moniepoint, Access, or Grey — such as own-account transfers, family upkeep, `Ajo`/`Esusu` thrift payouts, and loan repayments — risk being mistaken for taxable income.
2. **New 2026 Rules & Traps:** The old Consolidated Relief Allowance (CRA) is abolished and replaced by **Rent Relief** (`20%` capped at `₦500,000` for tenants with proof), worldwide FX income is taxable for Nigerian tax residents, and **Professional Services LLCs** are excluded from the `0%` Small Company CIT safe harbor.
3. **"Zero Tax ≠ Zero Filing" Penalties:** Under **NTAA 2025 Section 101**, even a `₦0`-tax individual or small company faces **₦100,000** for Month 1 + **₦50,000/month** thereafter for late or missed annual returns.

---

## Key Features

- **100% Deterministic NTA 2026 Tax Engine (Zero LLM Math):** Pure, unit-tested TypeScript (`src/lib/tax/nta2026.ts`) computing all 6 progressive PIT bands (`0%`, `15%`, `18%`, `21%`, `23%`, `25%`), Rent Relief, statutory deductions, Small Company `0%` CIT / `₦50M` Safe Harbor / `₦50M–₦100M` Gazette Advisory / Professional Services `30% + 4%` Dev Levy trap, NTAA Section 101 penalties, and the `₦25M` / `₦100M` NRS Bank-Reporting Flow Radar.
- **1-Click Nigerian Persona Demos + Real Statement Upload:** Test realistic Nigerian scenarios instantly (*Tunde — Lagos Remote Dev*, *Chidinma — Yaba Design Studio*, *Alhaji Bello — Abuja SME*) or upload real CSV bank statements (100% client-parsed) and PDF/image screenshots (Gemini multimodal OCR).
- **Live Mixed-Account X-Ray & Interactive Re-Classification:** Click any transaction's category badge to reclassify it and watch your Naira tax bill, Over-Taxation Shield, and PIT band bars update in real time.
- **English ↔ Nigerian Pidgin Voice/Chat Copilot:** Grounded strictly in your live computed Naira figures, with a Web Speech API mic button and graceful deterministic fallback.
- **1-Click NRS Filing Prep Pack (PDF & CSV):** Clean A4 printable vector audit-defense summary (including an **Excluded Non-Taxable Transfers Log** + TIN/LIRS/NRS filing checklist) plus downloadable CSV ledger.

---

## Architecture & Engineering Guardrails

- **Zero LLM Math:** Gemini is ONLY used to classify unstructured transaction narrations, perform multimodal OCR on uploaded PDF/screenshot statements, and explain deterministic results in English or Nigerian Pidgin. All Naira arithmetic runs in pure TypeScript (`src/lib/tax/nta2026.ts`).
- **Privacy-First Ephemeral Processing:** Bank statements are never persisted to any database (`store: false` on Gemini Interactions calls; CSV files are parsed directly in the browser).
- **Graceful Fallback:** If `GEMINI_API_KEY` is unset or rate-limited, KoboTax seamlessly uses its deterministic Nigerian fintech rule classifier (`src/lib/tax/fallbackClassifier.ts`) and grounded English/Pidgin advisor so the app never throws a 500 error.

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Optional: enable live Gemini AI classification, PDF/screenshot OCR & Copilot
cp .env.example .env.local
# Add GEMINI_API_KEY=... to .env.local (uses gemini-4-hydrogen by default)

# 3. Run deterministic tax engine & classifier unit tests
npx vitest run

# 4. Run development server
npm run dev

# 5. Build for production
npm run build
```

---

## Open-Source Libraries, APIs & AI Credits (Zura Hack Compliance)

In accordance with **Zura Hack: Beta Edition** rules, KoboTax explicitly credits all open-source software, APIs, and AI tools used in building this project:

- **Framework & Runtime:** [Next.js](https://nextjs.org/) (App Router), [React](https://react.dev/), [TypeScript](https://www.typescriptlang.org/)
- **Styling & Icons:** [Tailwind CSS](https://tailwindcss.com/), [Lucide Icons (`lucide-react`)](https://lucide.dev/), [`clsx`](https://github.com/lukeed/clsx), [`tailwind-merge`](https://github.com/dcastil/tailwind-merge)
- **Motion, WebGL & Vector Effects:** [GSAP & `@gsap/react` (`ScrollTrigger`)](https://gsap.com/), [Motion (`motion/react`)](https://motion.dev/), [Lenis](https://lenis.darkroom.engineering/), [Vanta.js](https://www.vantajs.com/) + [Three.js](https://threejs.org/), [Rough Notation](https://roughnotation.com/), [Lottie (`lottie-react`)](https://lottiereact.com/)
- **Typography:** [Instrument Serif](https://fonts.google.com/specimen/Instrument+Serif), [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) & [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono) via `next/font/google`
- **CSV Parsing:** [PapaParse](https://www.papaparse.com/)
- **Testing:** [Vitest](https://vitest.dev/)
- **AI & Voice APIs:** [Google Gemini API (`@google/genai`)](https://ai.google.dev/) using `gemini-4-hydrogen` (upgraded drop-in replacement for deprecated `gemini-2.5-flash`) via the Interactions API; browser-native [Web Speech API (`SpeechRecognition`)](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)
- **Hosting:** [Vercel](https://vercel.com/)
- **AI Coding Assistance:** Built with AI-assisted software engineering via **Google Antigravity**

---

## Legal Disclaimer

> KoboTax (NRS Shield) is an educational tax-estimation and filing-preparation copilot modeled on the Nigeria Tax Act 2025 & Nigeria Tax Administration Act 2025 (effective January 1, 2026). It is not formal legal or accounting advice. Verify final returns via your State Internal Revenue Service / Nigeria Revenue Service (NRS) portal or a licensed CITN tax practitioner.
