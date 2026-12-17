"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/format";

interface CheckmarkDrawProps {
  className?: string;
  size?: number;
  pulse?: boolean;
}

/**
 * Checkmark Draw + Confirm Pulse (Reel 2 #1 & Reel 3 #8)
 * The circle closes and the tick draws itself with spring continuity.
 */
export function CheckmarkDraw({
  className,
  size = 18,
  pulse = true,
}: CheckmarkDrawProps) {
  return (
    <span
      className={cn("relative inline-flex items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      {pulse && (
        <motion.span
          initial={{ scale: 0.7, opacity: 0.65 }}
          animate={{ scale: 1.75, opacity: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="pointer-events-none absolute inset-0 rounded-full bg-current"
        />
      )}
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <motion.circle
          cx="12"
          cy="12"
          r="9.5"
          initial={{ pathLength: 0, opacity: 0.4 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.path
          d="M8 12.3l2.7 2.7 5.5-5.8"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.28, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
    </span>
  );
}
