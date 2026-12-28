"use client";

import { useState } from "react";
import {
  Search,
  Send,
  Bot,
  UserCheck,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";
import type { Conversation, ConversationMode } from "@/lib/types";

interface InboxWorkspaceProps {
  conversations: Conversation[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  onChangeMode: (id: number, mode: ConversationMode) => void;
  onSendAdminMessage: (id: number, body: string) => void;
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
}: InboxWorkspaceProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"ALL" | ConversationMode>("ALL");
  const [draft, setDraft] = useState("");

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || draft.trim() === "") return;
    onSendAdminMessage(active.id, draft.trim());
    setDraft("");
  };

  return (
    <div className="flex h-full min-h-0 flex-1 overflow-hidden">
      {/* Column 1: Thread list */}
      <section className="flex w-80 shrink-0 flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-surface)]">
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
            <div className="p-6 text-center text-xs text-[var(--text-muted)]">
              Tidak ada percakapan yang sesuai filter.
            </div>
          ) : (
            filtered.map((conv) => {
              const isSelected = active?.id === conv.id;
              const lastMsg = conv.messages[conv.messages.length - 1];
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => onSelect(conv.id)}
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
      <section className="flex min-w-0 flex-1 flex-col bg-[var(--bg-canvas)]">
        {!active ? (
          <div className="flex flex-1 items-center justify-center p-8 text-sm text-[var(--text-muted)]">
            Pilih percakapan di sebelah kiri untuk mulai meninjau atau membalas.
          </div>
        ) : (
          <>
            <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4">
              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold text-[var(--text-primary)]">
                  {active.customerName}
                </h2>
                <p className="truncate font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-muted)]">
                  {CHANNEL_LABEL[active.channel]} · {active.instanceName} ·{" "}
                  {active.customerId}
                </p>
              </div>
              <div className="flex items-center gap-2">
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
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                    active.mode === "BOT_ACTIVE"
                      ? "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                      : "border-[var(--accent)] bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]"
                  }`}
                >
                  {active.mode === "BOT_ACTIVE" ? (
                    <>
                      <UserCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Ambil Alih Manual
                    </>
                  ) : (
                    <>
                      <Bot className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Aktifkan Bot Kembali
                    </>
                  )}
                </button>
              </div>
            </header>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {active.messages.map((msg) => {
                const isInbound = msg.direction === "inbound";
                const isBot = msg.direction === "outbound_bot";
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      isInbound ? "items-start" : "items-end"
                    }`}
                  >
                    <div
                      className={`max-w-[75%] rounded-lg border px-3.5 py-2.5 text-sm leading-relaxed ${
                        isInbound
                          ? "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                          : isBot
                            ? "border-[var(--accent)]/25 bg-[var(--accent-soft)] text-[var(--text-primary)]"
                            : "border-[var(--text-primary)] bg-[var(--text-primary)] text-white"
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
              className="flex items-center gap-2 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Balas manual sebagai admin (otomatis menjeda bot)..."
                className="flex-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] focus:ring-2 focus:ring-[var(--accent)]/15"
              />
              <button
                type="submit"
                disabled={draft.trim() === ""}
                className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-3.5 py-2 text-sm font-medium text-white transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-1"
              >
                <Send className="h-4 w-4" strokeWidth={1.75} />
                Kirim
              </button>
            </form>
          </>
        )}
      </section>

      {/* Column 3: RAG Guardrail inspector */}
      {active && (
        <aside className="hidden w-72 shrink-0 flex-col border-l border-[var(--border-hairline)] bg-[var(--bg-surface)] xl:flex">
          <div className="flex h-14 items-center gap-2 border-b border-[var(--border-hairline)] px-4">
            <ShieldCheck
              className="h-4 w-4 text-[var(--accent)]"
              strokeWidth={1.75}
            />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Audit Keputusan RAG
            </h3>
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
