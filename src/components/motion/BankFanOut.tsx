"use client";

import { useState } from "react";
import { motion } from "motion/react";

const NIGERIAN_BANKS = [
  { code: "GT", name: "GTBank", bg: "#DD4F05", fg: "#FFFFFF" },
  { code: "KD", name: "Kuda", bg: "#40196D", fg: "#FFFFFF" },
  { code: "OP", name: "OPay", bg: "#1DCF9F", fg: "#06261C" },
  { code: "GR", name: "Grey USD", bg: "#1E293B", fg: "#FFFFFF" },
  { code: "MP", name: "Moniepoint", bg: "#0357EE", fg: "#FFFFFF" },
];

interface BankFanOutProps {
  shortLabel: string;
  hoverLabel: string;
}

/**
 * Authentic Colorful Nigerian Bank Badge Fan-Out (Reel 3 #5)
 * Uses real Nigerian bank brand colors with clean spacing so letters are always crisp,
 * and fixed-width label container to prevent any layout jump on language switch.
 */
export function BankFanOut({ shortLabel, hoverLabel }: BankFanOutProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="hidden cursor-default items-center gap-2.5 lg:flex"
      aria-label="Supports GTBank, Kuda, OPay, Grey USD, and Moniepoint statements"
    >
      <div className="flex items-center">
        {NIGERIAN_BANKS.map((bank, index) => (
          <motion.div
            key={bank.code}
            animate={{
              marginLeft: index === 0 ? 0 : hovered ? 4 : -6,
              y: hovered ? (index % 2 === 0 ? -2 : 1) : 0,
              rotate: hovered ? (index - 2) * 3 : 0,
              scale: hovered ? 1.07 : 1,
            }}
            transition={{
              type: "spring",
              stiffness: 340,
              damping: 24,
            }}
            title={bank.name}
            style={{
              backgroundColor: bank.bg,
              color: bank.fg,
              zIndex: NIGERIAN_BANKS.length - index,
            }}
            className="font-num flex h-7 w-7 items-center justify-center rounded-full text-[9.5px] font-bold ring-2 ring-[var(--bg-canvas)] shadow-xs"
          >
            {bank.code}
          </motion.div>
        ))}
      </div>
      <span className="min-w-[84px] whitespace-nowrap text-[11px] font-medium text-[var(--ink-secondary)]">
        {hovered ? hoverLabel : shortLabel}
      </span>
    </div>
  );
}
