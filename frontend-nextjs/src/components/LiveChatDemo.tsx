"use client";

import { useEffect, useState } from "react";
import { Bot, Database, CheckCircle2 } from "lucide-react";

type Phase =
  | "customer_typing"
  | "customer_sent"
  | "rag_checking"
  | "bot_typing"
  | "bot_sent";

interface DemoScenario {
  id: string;
  label: string;
  langBadge: string;
  customerMsg: string;
  lookupText: string;
  matchText: string;
  botReply: string;
}

const SCENARIOS: DemoScenario[] = [
  {
    id: "id",
    label: "ID",
    langBadge: "Bahasa Indonesia",
    customerMsg: "Halo kak, earphone bluetooth wireless ada?",
    lookupText: "Cek RAG & stok SKU AS-AUDIO-TWS...",
    matchText: "Cocok · Stok 7 unit · NT$ 650",
    botReply:
      "Ada banget Kak! Earphone Wireless Bluetooth 5.3 masih ready 7 unit, harganya NT$ 650 sesuai katalog ya.",
  },
  {
    id: "jv",
    label: "Jawa",
    langBadge: "Bahasa Jawa",
    customerMsg: "Mas, charger AS-CHG-20W isih ready po ora? Piro regane?",
    lookupText: "Cek RAG & stok SKU AS-CHG-20W...",
    matchText: "Cocok · Stok 18 unit · NT$ 290",
    botReply:
      "Isih ready, Mas! Adaptor Fast Charging USB-C 20W isih ana stok 18 unit, regane NT$ 290 wae. Yen arep diorder kabari ya!",
  },
  {
    id: "zh-TW",
    label: "繁中",
    langBadge: "Mandarin Taiwan",
    customerMsg: "請問 AS-CHG-20W 還有現貨嗎？多少錢？",
    lookupText: "查詢 RAG 庫存 AS-CHG-20W...",
    matchText: "符合 · 庫存 18 件 · NT$ 290",
    botReply:
      "有的喔！20W 快速充電器目前還有 18 件現貨，價格是 NT$ 290，需要幫您保留可以跟我說～",
  },
];

export function LiveChatDemo() {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>("customer_typing");

  const scenario = SCENARIOS[scenarioIdx];

  useEffect(() => {
    const timers: number[] = [];
    setPhase("customer_typing");

    timers.push(window.setTimeout(() => setPhase("customer_sent"), 1100));
    timers.push(window.setTimeout(() => setPhase("rag_checking"), 2100));
    timers.push(window.setTimeout(() => setPhase("bot_typing"), 3400));
    timers.push(window.setTimeout(() => setPhase("bot_sent"), 4800));
    timers.push(
      window.setTimeout(() => {
        setScenarioIdx((prev) => (prev + 1) % SCENARIOS.length);
      }, 9000)
    );

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [scenarioIdx]);

  const showCustomerMsg = phase !== "customer_typing";
  const showRagStep =
    phase === "rag_checking" || phase === "bot_typing" || phase === "bot_sent";
  const showBotTyping = phase === "bot_typing";
  const showBotMsg = phase === "bot_sent";

  return (
    <div className="liquid-glass relative space-y-3 rounded-2xl p-5 shadow-[0_20px_50px_-20px_rgba(15,118,110,0.22)]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-soft)] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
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

        {/* 3-Language Switcher */}
        <div className="inline-flex rounded-lg border border-white/85 bg-white/60 p-0.5">
          {SCENARIOS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setScenarioIdx(idx)}
              className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition ${
                idx === scenarioIdx
                  ? "bg-[var(--accent)] text-white shadow-sm"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chat sequence */}
      <div className="min-h-[215px] space-y-3 py-1">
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
            <div
              key={`${scenario.id}-cust`}
              className="animate-msg-in flex flex-col items-start"
            >
              <div className="liquid-bubble-in max-w-[90%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed text-[var(--text-primary)]">
                {scenario.customerMsg}
              </div>
              <span className="mt-1 px-1 text-[10px] text-[var(--text-muted)]">
                Pelanggan · {scenario.langBadge}
              </span>
            </div>
          )}
        </div>

        {showRagStep && (
          <div className="animate-msg-in flex justify-center">
            <div
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-medium transition-all ${
                phase === "rag_checking"
                  ? "animate-pulse border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-white/90 bg-white/80 text-[var(--text-secondary)]"
              }`}
            >
              {phase === "rag_checking" ? (
                <>
                  <Database className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                  {scenario.lookupText}
                </>
              ) : (
                <>
                  <CheckCircle2
                    className="h-3 w-3 shrink-0 text-[var(--accent)]"
                    strokeWidth={1.75}
                  />
                  {scenario.matchText}
                </>
              )}
            </div>
          </div>
        )}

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
          <div
            key={`${scenario.id}-bot`}
            className="animate-msg-in flex flex-col items-end"
          >
            <div className="liquid-bubble-bot max-w-[92%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed text-[var(--text-primary)]">
              {scenario.botReply}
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
