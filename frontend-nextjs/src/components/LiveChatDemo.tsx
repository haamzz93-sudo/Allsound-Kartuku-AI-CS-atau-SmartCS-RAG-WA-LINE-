"use client";

import { useEffect, useState } from "react";
import { Bot, Database, CheckCircle2 } from "lucide-react";

type Phase =
  | "customer_typing"
  | "customer_sent"
  | "rag_checking"
  | "bot_typing"
  | "bot_sent";

export function LiveChatDemo() {
  const [phase, setPhase] = useState<Phase>("customer_typing");

  useEffect(() => {
    const schedule: Array<{ phase: Phase; delay: number }> = [
      { phase: "customer_sent", delay: 1400 },
      { phase: "rag_checking", delay: 2500 },
      { phase: "bot_typing", delay: 4000 },
      { phase: "bot_sent", delay: 5600 },
      { phase: "customer_typing", delay: 9800 },
    ];

    let timers: number[] = [];
    const runCycle = () => {
      setPhase("customer_typing");
      timers = schedule.map(({ phase: next, delay }) =>
        window.setTimeout(() => {
          setPhase(next);
          if (next === "customer_typing") {
            runCycle();
          }
        }, delay)
      );
    };

    runCycle();
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const showCustomerMsg = phase !== "customer_typing";
  const showRagStep =
    phase === "rag_checking" || phase === "bot_typing" || phase === "bot_sent";
  const showBotTyping = phase === "bot_typing";
  const showBotMsg = phase === "bot_sent";

  return (
    <div className="liquid-glass relative space-y-3 rounded-2xl p-5 shadow-[0_20px_50px_-20px_rgba(15,118,110,0.22)]">
      <div className="flex items-center justify-between border-b border-[var(--border-soft)] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <Bot className="h-4 w-4" strokeWidth={1.75} />
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              Simulasi Live RAG CS
            </p>
            <p className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--text-muted)]">
              WA · allsound-main · Auto-Reply
            </p>
          </div>
        </div>
        <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-medium text-[var(--accent)]">
          24/7 Aktif
        </span>
      </div>

      <div className="min-h-[210px] space-y-3 py-1">
        {/* Pelanggan typing / message */}
        <div className="flex flex-col items-start">
          {!showCustomerMsg ? (
            <div className="liquid-bubble-in inline-flex items-center gap-1 rounded-2xl px-3.5 py-2.5">
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-[var(--text-muted)]" />
              <span
                className="typing-dot h-1.5 w-1.5 rounded-full bg-[var(--text-muted)]"
                style={{ animationDelay: "0.18s" }}
              />
              <span
                className="typing-dot h-1.5 w-1.5 rounded-full bg-[var(--text-muted)]"
                style={{ animationDelay: "0.36s" }}
              />
              <span className="ml-1.5 text-[10px] text-[var(--text-muted)]">
                Pelanggan mengetik...
              </span>
            </div>
          ) : (
            <div className="animate-msg-in flex flex-col items-start">
              <div className="liquid-bubble-in max-w-[88%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed text-[var(--text-primary)]">
                Mas, charger AS-CHG-20W isih ready po ora? Piro regane?
              </div>
              <span className="mt-1 px-1 text-[10px] text-[var(--text-muted)]">
                Pelanggan · Bahasa Jawa
              </span>
            </div>
          )}
        </div>

        {/* RAG database lookup pill */}
        {showRagStep && (
          <div className="animate-msg-in flex justify-center">
            <div
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-medium transition-all ${
                phase === "rag_checking"
                  ? "border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)] animate-pulse"
                  : "border-white/90 bg-white/75 text-[var(--text-secondary)]"
              }`}
            >
              {phase === "rag_checking" ? (
                <>
                  <Database className="h-3 w-3" strokeWidth={1.75} />
                  Cek RAG &amp; stok SKU AS-CHG-20W...
                </>
              ) : (
                <>
                  <CheckCircle2
                    className="h-3 w-3 text-[var(--accent)]"
                    strokeWidth={1.75}
                  />
                  Cocok · Stok 18 unit · NT$ 290
                </>
              )}
            </div>
          </div>
        )}

        {/* Bot typing / reply */}
        {showBotTyping && (
          <div className="animate-msg-in flex flex-col items-end">
            <div className="liquid-bubble-bot inline-flex items-center gap-1 rounded-2xl px-3.5 py-2.5">
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
              <span
                className="typing-dot h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                style={{ animationDelay: "0.18s" }}
              />
              <span
                className="typing-dot h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                style={{ animationDelay: "0.36s" }}
              />
              <span className="ml-1.5 text-[10px] text-[var(--accent)]">
                AI merangkai balasan...
              </span>
            </div>
          </div>
        )}

        {showBotMsg && (
          <div className="animate-msg-in flex flex-col items-end">
            <div className="liquid-bubble-bot max-w-[92%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed text-[var(--text-primary)]">
              Isih ready, Mas! Adaptor Fast Charging USB-C 20W isih ana stok 18
              unit, regane NT$ 290 wae. Yen arep diorder langsung kabari ya!
            </div>
            <span className="mt-1 px-1 text-[10px] text-[var(--text-muted)]">
              SmartCS RAG · Gemini Flash Lite
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
