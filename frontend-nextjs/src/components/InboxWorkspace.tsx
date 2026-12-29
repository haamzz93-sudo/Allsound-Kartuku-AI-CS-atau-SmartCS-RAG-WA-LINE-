"use client";

import { useState } from "react";
import {
  Search,
  Send,
  Bot,
  UserCheck,
  AlertCircle,
  ShieldCheck,
  ArrowLeft,
  X,
} from "lucide-react";
import type { Conversation, ConversationMode } from "@/lib/types";

interface InboxWorkspaceProps {
  conversations: Conversation[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  onChangeMode: (id: number, mode: ConversationMode) => void;
  onSendAdminMessage: (id: number, body: string) => void;
  onSimulateCustomerMessage: (id: number, body: string) => Promise<void>;
}

const MODE_LABEL: Record<ConversationMode, string> = {
  BOT_ACTIVE: "Bot Aktif",
  HUMAN_TAKEOVER: "Manual Admin",
  NEEDS_ADMIN: "Perlu Admin",
};

const CHANNEL_LABEL: Record<Conversation["channel"], string> = {
  whatsapp_evolution: "WA",
  whatsapp_cloud: "WA API",
  line: "LINE",
};

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function InboxWorkspace({
  conversations,
  selectedId,
  onSelect,
  onChangeMode,
  onSendAdminMessage,
  onSimulateCustomerMessage,
}: InboxWorkspaceProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"ALL" | ConversationMode>("ALL");
  const [draft, setDraft] = useState("");
  const [composerMode, setComposerMode] = useState<"admin" | "simulate">("simulate");
  const [simulating, setSimulating] = useState(false);
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const [showAuditDrawer, setShowAuditDrawer] = useState(false);

  const filtered = conversations.filter((conv) => {
    const matchesFilter = filter === "ALL" || conv.mode === filter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      q === "" ||
      conv.customerName.toLowerCase().includes(q) ||
      conv.customerId.toLowerCase().includes(q) ||
      (conv.matchedSku?.toLowerCase().includes(q) ?? false);
    return matchesFilter && matchesQuery;
  });

  const active =
    conversations.find((c) => c.id === selectedId) ?? filtered[0] ?? null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || draft.trim() === "" || simulating) return;
    const text = draft.trim();
    setDraft("");
    if (composerMode === "simulate") {
      setSimulating(true);
      try {
        await onSimulateCustomerMessage(active.id, text);
      } finally {
        setSimulating(false);
      }
    } else {
      onSendAdminMessage(active.id, text);
    }
  };

  return (
    <div className="relative flex h-full min-h-0 flex-1 overflow-hidden">
      {/* Column 1: Thread list */}
      <section
        className={`liquid-panel flex flex-col border-r lg:flex lg:w-72 lg:shrink-0 xl:w-80 ${
          mobileShowChat ? "hidden" : "w-full flex-1 lg:flex-none"
        }`}
      >
        <div className="space-y-2 border-b border-[var(--border-hairline)] p-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-[var(--text-muted)]"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama, nomor, atau SKU..."
              className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] focus:ring-2 focus:ring-[var(--accent)]/15"
            />
          </div>
          <div className="flex gap-1">
            {(
              [
                ["ALL", "Semua"],
                ["NEEDS_ADMIN", "Perlu Admin"],
                ["BOT_ACTIVE", "Bot"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`flex-1 rounded px-2 py-1 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                  filter === key
                    ? "bg-[var(--text-primary)] text-white"
                    : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-hairline)]">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-xs leading-relaxed text-[var(--text-muted)]">
              {conversations.length === 0
                ? "Belum ada chat masuk. Kirim pesan ke nomor WhatsApp yang sudah di-scan untuk melihat chat real-time di sini."
                : "Tidak ada percakapan yang sesuai filter."}
            </div>
          ) : (
            filtered.map((conv) => {
              const isSelected = active?.id === conv.id;
              const lastMsg = conv.messages[conv.messages.length - 1];
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => {
                    onSelect(conv.id);
                    setMobileShowChat(true);
                  }}
                  className={`flex w-full items-start gap-2.5 px-3.5 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)] ${
                    isSelected
                      ? "bg-[var(--accent-soft)]/70"
                      : "hover:bg-[var(--bg-canvas)]"
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold ${
                      isSelected
                        ? "border-[var(--accent)]/30 bg-[var(--bg-surface)] text-[var(--accent)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {getInitials(conv.customerName)}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium text-[var(--text-primary)]">
                        {conv.customerName}
                      </span>
                      <span className="tabular-nums shrink-0 text-[11px] text-[var(--text-muted)]">
                        {conv.lastMessageAt}
                      </span>
                    </div>
                    <p className="truncate text-xs text-[var(--text-secondary)]">
                      {lastMsg ? lastMsg.body : "Belum ada pesan"}
                    </p>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <span className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-medium text-[var(--text-secondary)]">
                        {CHANNEL_LABEL[conv.channel]}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                          conv.mode === "NEEDS_ADMIN"
                            ? "bg-[var(--warn-bg)] text-[var(--warn-ink)]"
                            : conv.mode === "BOT_ACTIVE"
                              ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                              : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {MODE_LABEL[conv.mode]}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Column 2: Chat stream */}
      <section
        className={`min-w-0 flex-1 flex-col bg-transparent lg:flex ${
          mobileShowChat ? "flex" : "hidden"
        }`}
      >
        {!active ? (
          <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-[var(--text-muted)]">
            {conversations.length === 0
              ? "Menunggu pesan masuk dari WhatsApp yang sudah di-scan."
              : "Pilih percakapan di sebelah kiri untuk mulai meninjau atau membalas."}
          </div>
        ) : (
          <>
            <header className="liquid-panel flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-soft)] px-3 sm:px-4">
              <div className="flex min-w-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMobileShowChat(false)}
                  aria-label="Kembali ke daftar chat"
                  className="liquid-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-primary)] lg:hidden"
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
                </button>
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-semibold text-[var(--text-primary)]">
                    {active.customerName}
                  </h2>
                  <p className="truncate font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-muted)]">
                    {CHANNEL_LABEL[active.channel]} · {active.instanceName} ·{" "}
                    {active.customerId}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => setShowAuditDrawer((v) => !v)}
                  title="Lihat Audit Keputusan RAG"
                  className="liquid-btn inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap xl:hidden"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.75} />
                  <span className="hidden sm:inline">Audit</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeMode(
                      active.id,
                      active.mode === "BOT_ACTIVE"
                        ? "HUMAN_TAKEOVER"
                        : "BOT_ACTIVE"
                    )
                  }
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] sm:px-3 ${
                    active.mode === "BOT_ACTIVE"
                      ? "liquid-btn text-[var(--text-primary)]"
                      : "liquid-btn-primary"
                  }`}
                >
                  {active.mode === "BOT_ACTIVE" ? (
                    <>
                      <UserCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      <span className="hidden sm:inline">Ambil Alih</span>
                      <span className="sm:hidden">Manual</span>
                    </>
                  ) : (
                    <>
                      <Bot className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      <span className="hidden sm:inline">Aktifkan Bot</span>
                      <span className="sm:hidden">Bot</span>
                    </>
                  )}
                </button>
              </div>
            </header>

            <div className="flex-1 space-y-3 overflow-y-auto p-3 sm:p-5">
              {active.messages.map((msg) => {
                const isInbound = msg.direction === "inbound";
                const isBot = msg.direction === "outbound_bot";
                return (
                  <div
                    key={msg.id}
                    className={`animate-msg-in flex flex-col ${
                      isInbound ? "items-start" : "items-end"
                    }`}
                  >
                    <div
                      className={`max-w-[75%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                        isInbound
                          ? "liquid-bubble-in text-[var(--text-primary)]"
                          : isBot
                            ? "liquid-bubble-bot text-[var(--text-primary)]"
                            : "liquid-btn-dark text-white"
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{msg.body}</p>
                    </div>
                    <span className="mt-1 px-1 text-[10px] text-[var(--text-muted)] tabular-nums">
                      {isInbound
                        ? active.customerName
                        : isBot
                          ? "Bot RAG"
                          : "Admin"}{" "}
                      · {msg.createdAt}
                    </span>
                  </div>
                );
              })}

              {active.mode === "NEEDS_ADMIN" && (
                <div className="mx-auto flex max-w-md items-start gap-2.5 rounded-md border border-[var(--warn-ink)]/20 bg-[var(--warn-bg)] px-3.5 py-2.5 text-xs text-[var(--warn-ink)]">
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    strokeWidth={1.75}
                  />
                  <div>
                    <p className="font-semibold">
                      Tidak dijawab otomatis oleh bot
                    </p>
                    <p className="mt-0.5 leading-relaxed">
                      {active.decisionReason}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <form
              onSubmit={handleSubmit}
              className="liquid-panel space-y-2 border-t border-[var(--border-soft)] p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex shrink-0 rounded-lg border border-white/80 bg-white/45 p-0.5">
                  <button
                    type="button"
                    onClick={() => setComposerMode("simulate")}
                    className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                      composerMode === "simulate"
                        ? "liquid-btn-primary"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Bot className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                    Tes Bot RAG
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposerMode("admin")}
                    className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                      composerMode === "admin"
                        ? "liquid-btn-dark"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <UserCheck className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                    Balas Admin
                  </button>
                </div>
                {simulating && (
                  <span className="text-[11px] text-[var(--accent)]">
                    Mengecek SQLite &amp; Gemini...
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={draft}
                  disabled={simulating}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={
                    composerMode === "simulate"
                      ? "Tulis pesan customer (mis. 'AS-CHG-20W ada?' atau 'AS-PB-10K ready?')"
                      : "Balas manual sebagai admin (otomatis menjeda bot)..."
                  }
                  className="flex-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none disabled:opacity-60 focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] focus:ring-2 focus:ring-[var(--accent)]/15"
                />
                <button
                  type="submit"
                  disabled={draft.trim() === "" || simulating}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-1 ${
                    composerMode === "simulate"
                      ? "liquid-btn-primary"
                      : "liquid-btn-dark"
                  }`}
                >
                  <Send className="h-4 w-4" strokeWidth={1.75} />
                  {composerMode === "simulate" ? "Tes" : "Kirim"}
                </button>
              </div>
            </form>
          </>
        )}
      </section>

      {/* Column 3: RAG Guardrail inspector (inline on xl, drawer on smaller screens) */}
      {active && (
        <aside
          className={`liquid-panel flex-col border-l xl:static xl:flex xl:w-72 xl:shrink-0 ${
            showAuditDrawer
              ? "fixed inset-y-0 right-0 z-40 flex w-72 max-w-[85vw] shadow-2xl"
              : "hidden"
          }`}
        >
          <div className="flex h-14 items-center justify-between gap-2 border-b border-[var(--border-soft)] px-4">
            <div className="flex items-center gap-2">
              <ShieldCheck
                className="h-4 w-4 text-[var(--accent)]"
                strokeWidth={1.75}
              />
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Audit Keputusan RAG
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowAuditDrawer(false)}
              aria-label="Tutup panel audit"
              className="liquid-btn flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-secondary)] xl:hidden"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
          <div className="space-y-4 overflow-y-auto p-4 text-xs">
            <div>
              <p className="text-[11px] font-medium text-[var(--text-muted)]">
                Status Terakhir
              </p>
              <p className="mt-1 font-[family-name:var(--font-mono)] text-xs font-semibold text-[var(--text-primary)]">
                {active.lastDecision}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[var(--text-muted)]">
                SKU Terkait
              </p>
              <p className="mt-1 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)]">
                {active.matchedSku ?? "—"}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[var(--text-muted)]">
                Skor Kemiripan Vektor
              </p>
              <p className="mt-1 tabular-nums font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)]">
                {active.similarityScore !== null
                  ? active.similarityScore.toFixed(2)
                  : "—"}
              </p>
            </div>
            <div className="border-t border-[var(--border-hairline)] pt-3">
              <p className="text-[11px] font-medium text-[var(--text-muted)]">
                Alasan Sistem
              </p>
              <p className="mt-1 leading-relaxed text-[var(--text-secondary)]">
                {active.decisionReason}
              </p>
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
