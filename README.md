<div align="center">

# KoboTax (NRS Shield) 🛡️🇳🇬

**AI Tax Copilot & Bank-Statement Auditor for Nigeria's 2026 Tax Act (`NTA 2025` / `NTAA 2025` / `NRS`)**  
*Built for **Zura Hack: Beta Edition** — Track: `Fintech and payments` (`#zurahack` `@zura_hack`)*

[![Live App](https://img.shields.io/badge/Live_App-kobotax.vercel.app-4F5330?style=for-the-badge&logo=vercel&logoColor=EEE7D7)](https://kobotax.vercel.app)
[![Watch Demo](https://img.shields.io/badge/YouTube_HD_Demo-1:42-A83823?style=for-the-badge&logo=youtube&logoColor=white)](https://youtu.be/vV29fMteKvs)
[![X Launch Post](https://img.shields.io/badge/X_Demo_Post-%23zurahack-13150E?style=for-the-badge&logo=x&logoColor=EEE7D7)](https://x.com/gunawan1233463/status/2133524135045431524)
[![Unit Tests](https://img.shields.io/badge/Vitest-12%2F12_Passing-4F5330?style=for-the-badge&logo=vitest&logoColor=EEE7D7)](#quick-start)
[![Zero LLM Math](https://img.shields.io/badge/Engine-Zero_LLM_Math-866C32?style=for-the-badge)](#architecture--zero-llm-math-guardrails)

<br />

<a href="https://kobotax.vercel.app">
  <img src="docs/screenshots/01-hero-light.png" alt="KoboTax (NRS Shield) — Olive & Bone Light Mode Hero with Live Statement Check, Lekki-Ikoyi Link Bridge & Tax Verdict Ledger" width="100%" />
</a>

<sub><b>Live Hero & Tax Verdict Ledger</b> — Instant "Your inflow no be your income" interactive statement check, 1-click Nigerian demo personas, and real-time 2026 NTA calculations.</sub>

</div>

---

## Watch the 2-Minute Demo (`#zurahack` `@zura_hack`)

<div align="center">
  <a href="https://youtu.be/vV29fMteKvs">
    <img src="docs/screenshots/00-demo-thumbnail.png" alt="Watch KoboTax Zura Hack Demo Video on YouTube" width="88%" />
  </a>
  <p>
    ▶️ <a href="https://youtu.be/vV29fMteKvs"><b>Watch HD Demo on YouTube (1:42)</b></a> &nbsp;·&nbsp;
    🐦 <a href="https://x.com/gunawan1233463/status/2133524135045431524"><b>View Official Zura Hack Post on X</b></a> &nbsp;·&nbsp;
    🌐 <a href="https://kobotax.vercel.app"><b>Try Live App (No Signup)</b></a>
  </p>
</div>

---

## Why KoboTax? (The December 2026 Nigerian Reality)

January 1, 2026 ushered in the **Nigeria Tax Act (NTA) 2025**, the **Nigeria Tax Administration Act (NTAA) 2025**, and the **Nigeria Revenue Service (NRS)**. As millions of Nigerian remote developers, freelancers, and SMEs close their first full tax year under the new regime, three urgent problems hit home:

| Risk | What Happens to Everyday Nigerians | How KoboTax Shields You |
| :--- | :--- | :--- |
| **1. Mixed Bank Accounts** | Non-taxable transfers inside **GTBank, Kuda, OPay, Moniepoint, and Grey** (*Mummy upkeep*, *Ajo/Esusu* thrift payouts, *own-account transfers*, loan repayments) risk being mistaken for taxable income. | **Mixed-Account Statement X-Ray** auto-separates personal transfers, supports 1-click **By Sender** bulk shielding, and outputs an **Excluded Transfers Audit Log**. |
| **2. 2026 Law Shifts & Traps** | Old **CRA is abolished** and replaced by **Rent Relief** (`20%` capped at `₦500,000`), worldwide USD/GBP/EUR income is taxable for Nigerian residents, and **Professional Services LLCs** are excluded from `0%` Small Company CIT. | **Interactive 2026 NTA Simulator** models all 6 progressive PIT bands (`0%`–`25%`), Rent Relief slider, live editable FX rate, and triggers a clear **`0% → 34%` CIT Trap** alert for Professional Services studios. |
| **3. "Zero Tax ≠ Zero Filing"** | Under **NTAA 2025 Section 101**, missing an annual return — even when you owe **`₦0`** tax — triggers **`₦100,000`** in Month 1 + **`₦50,000`/month** thereafter. | **Compliance Shield & Filing Prep Pack** tracks the **`₦25M` / `₦100M` NRS Bank-Reporting Radar**, simulates NTAA Sec. 101 fines, and exports a clean A4 printable PDF + CSV ledger. |

---

## Product Tour (Live Production Screenshots)

### 1. Mixed-Account Statement X-Ray & Over-Taxation Shield
Paste SMS/WhatsApp bank alerts, upload CSV/PDF/screenshot statements, or load 3 realistic Nigerian personas in 1 click. Click any transaction row or switch to **By sender** to shield an entire sender at once and watch the Naira odometer recalculate live.

<img src="docs/screenshots/02-verdict-xray.png" alt="KoboTax Tax Verdict Ledger and Mixed-Account Statement X-Ray" width="100%" />

### 2. Deterministic 2026 NTA Simulator (6-Band PIT · Rent Relief · Company CIT Trap)
Explore every progressive band (`0%`, `15%`, `18%`, `21%`, `23%`, `25%`), slide your annual rent to see exact **Rent Relief** savings replacing CRA, adjust USD/NGN FX rates, or toggle **Individual PIT ↔ Company CIT** to test the `₦50M` Small Company safe harbor and Professional Services exclusion.

<img src="docs/screenshots/03-simulator-6band.png" alt="KoboTax 2026 NTA 6-Band Progressive PIT Simulator and Rent Relief Controls" width="100%" />

### 3. Full English ↔ Nigerian Pidgin UX, Dark Mode & Live Gemini AI Copilot
Switch the entire interface and AI Tax Copilot between **English** and **Nigerian Pidgin** with `0.00px` layout shift, toggle **Smoked Olive Dark Mode** (with pixel-locked night Lekki–Ikoyi Link Bridge art), ask tax questions by text or voice, listen via `Hear it / Hear Am`, or export a privacy-masked **Share Shield Card (PNG)**.

<img src="docs/screenshots/04-dark-pidgin-copilot.png" alt="KoboTax Smoked Olive Dark Mode with Nigerian Pidgin Interface and Live Gemini AI Tax Copilot Drawer" width="100%" />

---

## Architecture & Zero-LLM-Math Guardrails

KoboTax strictly separates **AI language/vision understanding** from **statutory Naira arithmetic** so tax totals can never hallucinate:

```mermaid
flowchart LR
    U["User Input<br/>(CSV · PDF/Image · SMS Alerts · 3 Personas)"] --> B["Client Browser<br/>(Local CSV & SMS Parser)"]
    B -->|"Unstructured Narrations / OCR"| API["Next.js Route Handlers<br/>/api/audit-statement & /api/copilot"]
    API -->|"store: false (Ephemeral)"| G["Google Gemini API<br/>(gemini-4-hydrogen Interactions API)"]
    API -->|"Graceful Fallback"| FB["Nigerian Fintech Rules<br/>(fallbackClassifier.ts)"]
    G --> E["Deterministic NTA 2026 Engine<br/>(src/lib/tax/nta2026.ts — Zero LLM Math)"]
    FB --> E
    B -->|"1-Click Reclassify & Simulator"| E
    E --> OUT["Live Verdict Ledger · NRS Radar ·<br/>Share PNG Card · A4 PDF / CSV Pack"]
```

- **Zero LLM Math:** Every Naira band, relief cap, CIT levy, and NTAA penalty is computed in pure, unit-tested TypeScript ([`src/lib/tax/nta2026.ts`](src/lib/tax/nta2026.ts)).
- **Privacy-First Ephemeral Processing:** No database, no signup wall, and `store: false` on Gemini Interactions API calls — bank statements never persist on any server.
- **Zero-500 Graceful Fallback:** If `GEMINI_API_KEY` is unset or rate-limited, KoboTax automatically falls back to deterministic Nigerian fintech regex rules ([`src/lib/tax/fallbackClassifier.ts`](src/lib/tax/fallbackClassifier.ts)) and a grounded English/Pidgin advisor.

---

## 2026 Nigeria Tax Act (`NTA 2025` / `NTAA 2025`) Coverage

| Statutory Rule | Implemented Logic in `nta2026.ts` |
| :--- | :--- |
| **Individual PIT (6 Progressive Bands)** | `0%` (`≤₦800k`) · `15%` (`₦800k–₦3M`) · `18%` (`₦3M–₦12M`) · `21%` (`₦12M–₦25M`) · `23%` (`₦25M–₦50M`) · `25%` (`>₦50M`) |
| **Rent Relief (Replaces CRA)** | `min(20% × annual rent paid, ₦500,000)` for tenants with proof; CRA explicitly zeroed with live CRA-vs-2026 delta |
| **Statutory Deductions** | Pension (RSA), NHF, NHIS, and allowable wholly-and-exclusively work costs (Starlink, Band A power, SaaS, hardware) |
| **Small Company `0%` CIT & Trap** | `≤₦50M` confirmed `0%` safe harbor + VAT exempt · `₦50M–₦100M` gazette advisory (mandatory VAT `>₦50M`) · fixed assets `≤₦250M` · **Professional Services excluded** (`30%` CIT + `4%` Dev Levy) |
| **NTAA Section 101 Late-Filing Fines** | `₦100,000` for Month 1 + `₦50,000` per subsequent month (applies even to `₦0`-tax Nil Returns) |
| **NRS Bank-Reporting Flow Radar** | Tracks cumulative inflows against `₦25,000,000` (individuals) and `₦100,000,000` (companies) thresholds |

---

## Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/SaiyidinaFadhailAmal/kobotax.git
cd kobotax

# 2. Install dependencies
npm install

# 3. Optional: enable live Gemini AI classification, PDF/screenshot OCR & Pidgin Copilot
cp .env.example .env.local
# Add GEMINI_API_KEY=... to .env.local (uses gemini-4-hydrogen by default)

# 4. Run deterministic tax engine, CSV & SMS alert parser unit tests (12/12 passing)
npx vitest run

# 5. Start local development server
npm run dev

# 6. Build for production
npm run build
```

---

## Open-Source Libraries, APIs & AI Credits (Zura Hack Compliance)

In accordance with **Zura Hack: Beta Edition** rules, KoboTax explicitly credits all open-source software, APIs, and AI tools used in building this project:

- **Framework & Runtime:** [Next.js 16](https://nextjs.org/) (App Router), [React 19](https://react.dev/), [TypeScript](https://www.typescriptlang.org/)
- **Styling & Icons:** [Tailwind CSS v4](https://tailwindcss.com/), [Lucide Icons (`lucide-react`)](https://lucide.dev/), [`clsx`](https://github.com/lukeed/clsx), [`tailwind-merge`](https://github.com/dcastil/tailwind-merge)
- **Motion, WebGL & Vector Craft:** [GSAP & `@gsap/react`](https://gsap.com/), [Motion (`motion/react`)](https://motion.dev/), [Lenis](https://lenis.darkroom.engineering/), [Vanta.js](https://www.vantajs.com/) + [Three.js](https://threejs.org/), [Rough Notation](https://roughnotation.com/), [Lottie (`lottie-react`)](https://lottiereact.com/)
- **Typography:** [Instrument Serif](https://fonts.google.com/specimen/Instrument+Serif), [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) & [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono) via `next/font/google`
- **Parsing & Testing:** [PapaParse](https://www.papaparse.com/), [Vitest](https://vitest.dev/)
- **AI & Voice APIs:** [Google Gemini API (`@google/genai`)](https://ai.google.dev/) using `gemini-4-hydrogen` via the Interactions API; browser-native [Web Speech API (`SpeechRecognition` & `SpeechSynthesis`)](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)
- **Hosting:** [Vercel](https://vercel.com/)
- **AI Coding Assistance:** Built with AI-assisted software engineering via **Google Antigravity**

---

## Legal Disclaimer

> KoboTax (NRS Shield) is an educational tax-estimation and filing-preparation copilot modeled on the Nigeria Tax Act 2025 & Nigeria Tax Administration Act 2025 (effective January 1, 2026). It is not formal legal or accounting advice. Verify final returns via your State Internal Revenue Service / Nigeria Revenue Service (NRS) portal or a licensed CITN tax practitioner.
