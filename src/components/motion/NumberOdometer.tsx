"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/format";

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

interface NumberOdometerProps {
  value: string;
  className?: string;
}

/**
 * Mechanical Number Odometer (Reel 3 #2)
 * Every numeric digit rolls smoothly along a vertical reel instead of snapping abruptly.
 */
export function NumberOdometer({ value, className }: NumberOdometerProps) {
  const chars = value.split("");

  return (
    <span
      className={cn(
        "font-num inline-flex items-baseline leading-none tracking-tight",
        className
      )}
      aria-label={value}
    >
      {chars.map((char, idx) => {
        const isDigit = char >= "0" && char <= "9";
        // Anchor key from right so positional place values roll cleanly when length changes
        const placeKey = `${chars.length - idx}-${isDigit ? "d" : char}`;

        if (!isDigit) {
          return (
            <span key={placeKey} aria-hidden="true" className="inline-block">
              {char}
            </span>
          );
        }

        const digitNum = Number(char);

        return (
          <span
            key={placeKey}
            aria-hidden="true"
            className="relative inline-flex h-[1.08em] w-[0.62em] justify-center overflow-hidden"
          >
            <motion.span
              initial={false}
              animate={{ y: `${-digitNum * 10}%` }}
              transition={{
                type: "spring",
                stiffness: 185,
                damping: 24,
                mass: 0.75,
              }}
              className="flex flex-col will-change-transform"
              style={{ height: "1000%" }}
            >
              {DIGITS.map((d) => (
                <span
                  key={d}
                  className="flex h-[10%] items-center justify-center leading-none"
                >
                  {d}
                </span>
              ))}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}
