"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/format";

interface VantaEffectInstance {
  destroy?: () => void;
  setOptions?: (opts: Record<string, unknown>) => void;
}

interface VantaHeroBackdropProps {
  className?: string;
}

/**
 * Subtle WebGL Vanta.js FOG Atmospheric Backdrop
 * Dynamically synchronized to the Olive (#4F5330) & Bone (#EEE7D7) Light/Dark palette.
 * Gracefully degrades to static CSS canvas if WebGL or reduced-motion is active.
 */
export function VantaHeroBackdrop({ className }: VantaHeroBackdropProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const effectRef = useRef<VantaEffectInstance | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof window === "undefined") return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    let cancelled = false;

    const getPaletteOptions = (isDark: boolean) =>
      isDark
        ? {
            highlightColor: 0x3b4024,
            midtoneColor: 0x222616,
            lowlightColor: 0x13150e,
            baseColor: 0x13150e,
            blurFactor: 0.62,
            speed: 0.75,
            zoom: 1.05,
          }
        : {
            highlightColor: 0xf7f3e9,
            midtoneColor: 0xeee7d7,
            lowlightColor: 0xd9cfb6,
            baseColor: 0xeee7d7,
            blurFactor: 0.65,
            speed: 0.65,
            zoom: 1.0,
          };

    const initVanta = async () => {
      try {
        const THREE = await import("three");
        const vantaMod = (await import("vanta/dist/vanta.fog.min")) as {
          default?: (opts: Record<string, unknown>) => VantaEffectInstance;
        };
        const FOG = vantaMod.default;
        if (cancelled || !FOG || !containerRef.current) return;

        const isDark = document.documentElement.classList.contains("dark");
        effectRef.current = FOG({
          el: containerRef.current,
          THREE,
          mouseControls: true,
          touchControls: false,
          gyroControls: false,
          minHeight: 200,
          minWidth: 200,
          ...getPaletteOptions(isDark),
        });
      } catch {
        // Silently degrade if WebGL is unavailable in headless/constrained environments
      }
    };

    void initVanta();

    // Keep Vanta WebGL colors seamlessly synced with Radial Dark-Mode Ink Wipe
    const observer = new MutationObserver(() => {
      const isDark = document.documentElement.classList.contains("dark");
      if (effectRef.current?.setOptions) {
        effectRef.current.setOptions(getPaletteOptions(isDark));
      }
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => {
      cancelled = true;
      observer.disconnect();
      if (effectRef.current?.destroy) {
        effectRef.current.destroy();
        effectRef.current = null;
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 opacity-65 transition-opacity duration-500",
        className
      )}
    />
  );
}
