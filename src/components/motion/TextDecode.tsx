"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/format";

const GLYPHS = "0123456789₦%//ABCDEFGHIJKLMNOPQRSTUVWXYZ";

interface TextDecodeProps {
  text: string;
  className?: string;
  durationMs?: number;
}

/**
 * Text Decode Transition (Reel 3 #3)
 * Letters briefly scramble and resolve cleanly left-to-right on mount or text change.
 */
export function TextDecode({
  text,
  className,
  durationMs = 480,
}: TextDecodeProps) {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(text);
      return;
    }

    let frameId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const revealedCount = Math.floor(progress * text.length);

      let out = "";
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === " " || ch === "·" || ch === "/" || ch === "—") {
          out += ch;
        } else if (i < revealedCount) {
          out += ch;
        } else {
          out += GLYPHS[Math.floor((now / 32 + i * 7) % GLYPHS.length)];
        }
      }
      setDisplay(out);

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        setDisplay(text);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [text, durationMs]);

  return <span className={cn("font-num", className)}>{display}</span>;
}
