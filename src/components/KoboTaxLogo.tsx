"use client";

import { cn } from "@/lib/format";

interface KoboTaxLogoProps {
  className?: string;
  size?: number;
}

/**
 * Bespoke Luxury KoboTax Mark:
 * Swiss Private-Bank Octagonal Vault Crest in Sovereign Emerald & Burnished Champagne Gold,
 * housing a precision double-bar Nigerian Naira (₦) monogram.
 */
export function KoboTaxLogo({ className, size = 34 }: KoboTaxLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", className)}
      aria-hidden="true"
    >
      {/* Sovereign Emerald crest fill + crisp border */}
      <path
        d="M18 2.2L31.2 7.2V17.4C31.2 25.1 25.6 30.8 18 33.6C10.4 30.8 4.8 25.1 4.8 17.4V7.2L18 2.2Z"
        fill="var(--brand-soft)"
        stroke="var(--brand)"
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      {/* Burnished Champagne Gold inner precision hairline */}
      <path
        d="M18 5.2L28.4 9.1V17.2C28.4 23.3 24 27.9 18 30.3C12 27.9 7.6 23.3 7.6 17.2V9.1L18 5.2Z"
        stroke="var(--gold)"
        strokeOpacity="0.65"
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      {/* Precision Naira (₦) Monogram */}
      <path
        d="M13.2 23.8V12.2L22.8 23.8V12.2"
        stroke="var(--brand)"
        strokeWidth="2.05"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10.8 16.4H25.2"
        stroke="var(--brand)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M10.8 19.6H25.2"
        stroke="var(--brand)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Champagne Gold Crown Diamond */}
      <path
        d="M18 6.8L19.4 8.2L18 9.6L16.6 8.2L18 6.8Z"
        fill="var(--gold)"
      />
    </svg>
  );
}
