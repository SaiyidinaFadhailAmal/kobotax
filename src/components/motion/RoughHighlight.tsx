"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { annotate } from "rough-notation";
import type { RoughAnnotation, RoughAnnotationType } from "rough-notation/lib/model";
import { cn } from "@/lib/format";

interface RoughHighlightProps {
  children: ReactNode;
  type?: RoughAnnotationType;
  tone?: "brand" | "gold" | "alert";
  strokeWidth?: number;
  padding?: number | [number, number] | [number, number, number, number];
  iterations?: number;
  brackets?: ("left" | "right" | "top" | "bottom")[];
  delayMs?: number;
  triggerKey?: string | number;
  show?: boolean;
  className?: string;
}

function resolveCssColor(tone: "brand" | "gold" | "alert", type: RoughAnnotationType): string {
  if (typeof window === "undefined") return "#4F5330";
  const styles = getComputedStyle(document.documentElement);
  if (type === "highlight") {
    if (tone === "alert") return styles.getPropertyValue("--alert-soft").trim() || "#F5E2DA";
    if (tone === "gold") return styles.getPropertyValue("--gold-soft").trim() || "#ECE3CC";
    return styles.getPropertyValue("--brand-soft").trim() || "#E2E0CF";
  }
  if (tone === "alert") return styles.getPropertyValue("--alert").trim() || "#A83823";
  if (tone === "gold") return styles.getPropertyValue("--gold").trim() || "#866C32";
  return styles.getPropertyValue("--brand").trim() || "#4F5330";
}

/**
 * Rough Notation Auditor Ink Annotation
 * Hand-drawn underline, circle, bracket, highlight, or strike-through synced to Olive & Bone themes.
 */
export function RoughHighlight({
  children,
  type = "underline",
  tone = "brand",
  strokeWidth = 2,
  padding = 3,
  iterations = 2,
  brackets,
  delayMs = 260,
  triggerKey,
  show = true,
  className,
}: RoughHighlightProps) {
  const elRef = useRef<HTMLSpanElement | null>(null);
  const annotationRef = useRef<RoughAnnotation | null>(null);

  useEffect(() => {
    const el = elRef.current;
    if (!el || !show) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let timerId: number | undefined;

    const mountAnnotation = (animate: boolean) => {
      annotationRef.current?.remove();
      const color = resolveCssColor(tone, type);
      const ann = annotate(el, {
        type,
        color,
        strokeWidth,
        padding,
        iterations,
        brackets,
        animate: animate && !prefersReduced,
        animationDuration: 620,
      });
      annotationRef.current = ann;
      ann.show();
    };

    timerId = window.setTimeout(() => {
      mountAnnotation(true);
    }, delayMs);

    // Re-tint automatically when Light <-> Dark ink wipe toggles
    const observer = new MutationObserver(() => {
      mountAnnotation(false);
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId);
      observer.disconnect();
      annotationRef.current?.remove();
      annotationRef.current = null;
    };
  }, [type, tone, strokeWidth, padding, iterations, brackets, delayMs, triggerKey, show]);

  return (
    <span ref={elRef} className={cn("inline-block", className)}>
      {children}
    </span>
  );
}
