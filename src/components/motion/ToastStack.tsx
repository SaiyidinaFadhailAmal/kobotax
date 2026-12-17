"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, X } from "lucide-react";
import { CheckmarkDraw } from "@/components/motion/CheckmarkDraw";
import { cn } from "@/lib/format";

export interface ToastItem {
  id: string;
  title: string;
  detail?: string;
  tone?: "emerald" | "alert";
}

interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

/**
 * Interactive Compressing Toast Stack (Reel 3 #6)
 * Positioned cleanly at bottom-right so it never collides with Next.js dev badge or left ledger.
 */
export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  const [expanded, setExpanded] = useState(false);

  if (toasts.length === 0) return null;

  const visible = toasts.slice(-3);

  return (
    <div
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
      className="no-print fixed right-5 bottom-5 z-50 hidden w-80 sm:block"
      aria-live="polite"
    >
      <div className="relative flex flex-col-reverse">
        <AnimatePresence initial={false}>
          {visible.map((toast, idx) => {
            const depth = visible.length - 1 - idx;
            const yOffset = expanded ? -(depth * 64) : -(depth * 9);
            const scale = expanded ? 1 : 1 - depth * 0.04;
            const opacity = expanded ? 1 : 1 - depth * 0.24;

            return (
              <motion.div
                key={toast.id}
                layout
                initial={{ opacity: 0, y: 20, scale: 0.94 }}
                animate={{
                  opacity,
                  y: yOffset,
                  scale,
                  zIndex: 30 - depth,
                }}
                exit={{ opacity: 0, y: 14, scale: 0.92 }}
                transition={{
                  type: "spring",
                  stiffness: 320,
                  damping: 28,
                }}
                className={cn(
                  "editorial-sheet absolute right-0 bottom-0 left-0 flex items-start gap-2.5 rounded-xl px-3.5 py-3 shadow-md backdrop-blur-md",
                  toast.tone === "alert"
                    ? "border-[var(--alert-border)]"
                    : "border-[var(--brand-border)]"
                )}
              >
                <div
                  className={cn(
                    "mt-0.5 shrink-0",
                    toast.tone === "alert"
                      ? "text-[var(--alert)]"
                      : "text-[var(--brand)]"
                  )}
                >
                  {toast.tone === "alert" ? (
                    <AlertTriangle className="h-4 w-4" />
                  ) : (
                    <CheckmarkDraw size={17} pulse={depth === 0} />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-[var(--ink-primary)]">
                    {toast.title}
                  </p>
                  {toast.detail && (
                    <p className="mt-0.5 truncate text-[11px] text-[var(--ink-secondary)]">
                      {toast.detail}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onDismiss(toast.id)}
                  aria-label="Dismiss notification"
                  className="cursor-pointer rounded p-0.5 text-[var(--ink-muted)] transition hover:text-[var(--ink-primary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
