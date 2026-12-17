"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  buildCopilotWaveLottie,
  buildShieldPulseLottie,
} from "@/lib/lottie/animations";
import { cn } from "@/lib/format";

const LottieSvg = dynamic(
  () => import("lottie-react").then((mod) => mod.LottieSvg),
  { ssr: false }
);

interface KoboLottieProps {
  variant: "shield-pulse" | "copilot-wave";
  size?: number;
  className?: string;
}

/**
 * Theme-synced Lottie Vector Animation Component (powered by lottie-react v3 LottieSvg).
 * Automatically shifts vector colors between Heritage Olive (#4F5330) and Dark Moss-Olive (#B0B972).
 */
export function KoboLottie({
  variant,
  size = 24,
  className,
}: KoboLottieProps) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const sync = () => setIsDark(document.documentElement.classList.contains("dark"));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);

  const animationData = useMemo(() => {
    return variant === "copilot-wave"
      ? buildCopilotWaveLottie(isDark)
      : buildShieldPulseLottie(isDark);
  }, [variant, isDark]);

  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <LottieSvg
        key={`${variant}-${isDark ? "dark" : "light"}`}
        src={animationData}
        loop
        autoplay
        style={{ width: size, height: size }}
      />
    </span>
  );
}
