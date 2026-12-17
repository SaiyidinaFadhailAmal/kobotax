"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  MessageSquareText,
  Mic,
  MicOff,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { KoboTaxLogo } from "@/components/KoboTaxLogo";
import { KoboLottie } from "@/components/motion/KoboLottie";
import { cn, formatNaira } from "@/lib/format";
import { UI_COPY, type AppLanguage } from "@/lib/i18n";
import type { AuditTaxSummary, TaxpayerProfile } from "@/lib/tax/nta2026";

interface PidginCopilotDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  profile: TaxpayerProfile;
  summary: AuditTaxSummary;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  language: AppLanguage;
  source?: string;
}

interface SpeechRecognitionEventLike {
  results: { [index: number]: { [index: number]: { transcript: string } } };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

const QUICK_QUESTIONS: { en: string; pidgin: string }[] = [
  {
    en: "How does NRS tax my Grey/Deel USD income?",
    pidgin: "I earn USD for Grey, NRS go tax me?",
  },
  {
    en: "Why does a ₦0-tax company face a ₦100k fine?",
    pidgin: "Why ₦0 tax small company fit chop ₦100k fine?",
  },
  {
    en: "How does 2026 Rent Relief work?",
    pidgin: "How Rent Relief take work for Lekki rent?",
  },
  {
    en: "Are family transfers or Ajo taxable?",
    pidgin: "If my mama send me money, e join my tax?",
  },
];

function renderFormattedText(text: string) {
  const lines = text.split("\n").filter((l) => l.trim().length > 0);
  return (
    <div className="space-y-1.5 text-xs leading-relaxed sm:text-[13px]">
      {lines.map((line, i) => {
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <p key={i} className={cn(line.trim().startsWith("•") && "pl-1")}>
            {parts.map((part, j) => {
              if (part.startsWith("**") && part.endsWith("**")) {
                return (
                  <strong key={j} className="font-bold text-[var(--ink-primary)]">
                    {part.slice(2, -2)}
                  </strong>
                );
              }
              return <span key={j}>{part}</span>;
            })}
          </p>
        );
      })}
    </div>
  );
}

export function PidginCopilotDrawer({
  open,
  onOpenChange,
  language,
  onChangeLanguage,
  profile,
  summary,
}: PidginCopilotDrawerProps) {
  const t = UI_COPY[language].copilot;
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [micNote, setMicNote] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      language,
      content: UI_COPY[language].copilot.welcome,
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const msgCounterRef = useRef(1);

  // Keep initial welcome message synced when user toggles global language before chatting
  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0].id === "welcome"
        ? [{ ...prev[0], language, content: UI_COPY[language].copilot.welcome }]
        : prev
    );
  }, [language]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  const sendMessage = async (textToSend?: string) => {
    const query = (textToSend ?? input).trim();
    if (!query || isLoading) return;

    const userMsg: ChatMessage = {
      id: `u-${msgCounterRef.current++}`,
      role: "user",
      content: query,
      language,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: query,
          language,
          history: messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
          profile,
          summary,
        }),
      });

      const data = (await res.json()) as {
        reply?: string;
        source?: string;
        model?: string;
        error?: string;
      };

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${msgCounterRef.current++}`,
          role: "assistant",
          language,
          content: data.reply || data.error || "Please try again.",
          source:
            data.source === "gemini"
              ? `Gemini (${data.model || "gemini-4-hydrogen"})`
              : "NTA 2026 Grounded Engine",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${msgCounterRef.current++}`,
          role: "assistant",
          language,
          content:
            language === "pidgin"
              ? "Network hiccup small — abeg tap send again!"
              : "Network hiccup — please retry sending your question.",
          source: "Offline Guard",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleVoiceInput = () => {
    setMicNote(null);
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };

    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechCtor) {
      setMicNote("Voice input requires Chrome, Edge, or Safari.");
      return;
    }

    try {
      const recognition = new SpeechCtor();
      recognition.lang = "en-NG";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      recognition.onerror = () => {
        setIsListening(false);
        setMicNote("Microphone permission needed — or type below.");
      };
      recognition.onend = () => setIsListening(false);
      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setMicNote("Microphone unavailable on this browser.");
    }
  };

  return (
    <>
      {/* Mobile-only Emerald Trigger Pill (Strictly consistent with Light/Dark!) */}
      <AnimatePresence>
        {!open && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 16, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.94 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => onOpenChange(true)}
            className="no-print fixed right-4 bottom-4 z-40 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--brand)] px-4 py-2.5 text-xs font-bold text-[var(--on-brand)] shadow-lg md:hidden"
          >
            <MessageSquareText className="h-4 w-4" />
            <span>{t.askFab}</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Stage-the-Focus Backdrop + Drawer */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="no-print fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px]"
              onClick={() => onOpenChange(false)}
              aria-hidden="true"
            />

            <motion.aside
              aria-label="KoboTax English & Nigerian Pidgin Copilot"
              initial={{ x: "100%", opacity: 0.8 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: "100%", opacity: 0.8 }}
              transition={{ type: "spring", stiffness: 340, damping: 34 }}
              className="no-print fixed inset-y-0 right-0 z-50 flex w-full max-w-[440px] flex-col border-l border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl"
            >
              {/* Header */}
              <div className="border-b border-[var(--border-hairline)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <KoboTaxLogo size={30} />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h2 className="text-sm font-extrabold text-[var(--ink-primary)]">
                          {t.title}
                        </h2>
                        <KoboLottie variant="copilot-wave" size={18} />
                      </div>
                      <p className="text-[11px] text-[var(--ink-muted)]">
                        {t.syncedPrefix} {profile.name.split(" ")[0]}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenChange(false)}
                    aria-label="Close Copilot"
                    className="cursor-pointer rounded-lg p-1.5 text-[var(--ink-muted)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Synced Language Toggle */}
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="relative inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5">
                    {(
                      [
                        { id: "en", label: "English" },
                        { id: "pidgin", label: "Naija Pidgin" },
                      ] as const
                    ).map((opt) => {
                      const active = language === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onChangeLanguage(opt.id)}
                          className={cn(
                            "relative z-10 cursor-pointer rounded-md px-3 py-1 text-xs font-bold transition-colors",
                            active ? "text-[var(--on-brand)]" : "text-[var(--ink-secondary)]"
                          )}
                        >
                          {active && (
                            <motion.span
                              layoutId="copilot-lang-pill"
                              transition={{ type: "spring", stiffness: 400, damping: 30 }}
                              className="absolute inset-0 -z-10 rounded-md bg-[var(--brand)]"
                            />
                          )}
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="inline-flex items-center gap-1 rounded-md bg-[var(--brand-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--brand)]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span className="font-num">{formatNaira(summary.activeAnnualTax)}</span>
                  </div>
                </div>
              </div>

              {/* Scrollable Feed */}
              <div
                ref={scrollRef}
                data-lenis-prevent
                className="flex-1 space-y-3 overflow-y-auto bg-[var(--bg-canvas)] p-4"
              >
                {messages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18 }}
                    className={cn(
                      "flex flex-col",
                      msg.role === "user" ? "items-end" : "items-start"
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[90%] rounded-xl px-3.5 py-2.5",
                        msg.role === "user"
                          ? "rounded-br-xs bg-[var(--brand)] text-[var(--on-brand)]"
                          : "rounded-bl-xs border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                      )}
                    >
                      {msg.role === "user" ? (
                        <p className="text-xs leading-relaxed sm:text-[13px]">{msg.content}</p>
                      ) : (
                        renderFormattedText(msg.content)
                      )}
                    </div>
                    {msg.source && (
                      <span className="mt-1 px-1 text-[10px] font-medium text-[var(--ink-muted)]">
                        {msg.source}
                      </span>
                    )}
                  </motion.div>
                ))}

                {isLoading && (
                  <div className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs text-[var(--ink-secondary)]">
                    <KoboLottie variant="copilot-wave" size={20} />
                    <span>{t.thinking}</span>
                  </div>
                )}
              </div>

              {/* Blur-Crossfade Quick Questions */}
              <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 pt-3 pb-2">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={language}
                    initial={{ opacity: 0, filter: "blur(3px)" }}
                    animate={{ opacity: 1, filter: "blur(0px)" }}
                    exit={{ opacity: 0, filter: "blur(3px)" }}
                    transition={{ duration: 0.16 }}
                    className="flex flex-wrap gap-1.5"
                  >
                    {QUICK_QUESTIONS.map((item, idx) => {
                      const label = language === "pidgin" ? item.pidgin : item.en;
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={isLoading}
                          onClick={() => void sendMessage(label)}
                          className="cursor-pointer rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 text-left text-[11px] font-semibold text-[var(--ink-primary)] transition hover:border-[var(--brand)] hover:text-[var(--brand)] disabled:opacity-50"
                        >
                          {label}
                        </button>
                      );
                    })}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendMessage();
                }}
                className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3"
              >
                {micNote && (
                  <p className="mb-2 text-[11px] font-medium text-[var(--alert)]">{micNote}</p>
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleVoiceInput}
                    aria-label={isListening ? "Stop voice input" : "Start voice input"}
                    className={cn(
                      "flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition",
                      isListening
                        ? "animate-pulse border-[var(--alert)] bg-[var(--alert-soft)] text-[var(--alert)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[var(--brand)] hover:text-[var(--brand)]"
                    )}
                  >
                    {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  </button>

                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={t.placeholder}
                    className="h-10 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand)] focus:bg-[var(--bg-surface)] focus:outline-none sm:text-sm"
                  />

                  <button
                    type="submit"
                    disabled={!input.trim() || isLoading}
                    aria-label="Send message"
                    className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[var(--brand)] text-[var(--on-brand)] transition hover:bg-[var(--brand-hover)] disabled:opacity-40"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </form>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
