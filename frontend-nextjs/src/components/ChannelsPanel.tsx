"use client";

import { QrCode, Smartphone, Webhook } from "lucide-react";
import type { ChannelConnection } from "@/lib/types";

interface ChannelsPanelProps {
  channels: ChannelConnection[];
}

const CHANNEL_TITLE: Record<ChannelConnection["channel"], string> = {
  whatsapp_evolution: "WhatsApp (Evolution API · Linked Devices)",
  whatsapp_cloud: "WhatsApp Business Cloud API (Meta Resmi)",
  line: "LINE Messenger (LINE Messaging API)",
};

const STATUS_BADGE: Record<
  ChannelConnection["status"],
  { label: string; className: string }
> = {
  connected: {
    label: "Terhubung",
    className: "bg-[var(--accent-soft)] text-[var(--accent)]",
  },
  awaiting_qr: {
    label: "Menunggu Setup / QR",
    className: "bg-[var(--warn-bg)] text-[var(--warn-ink)]",
  },
  disconnected: {
    label: "Belum Aktif",
    className: "bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
  },
};

export function ChannelsPanel({ channels }: ChannelsPanelProps) {
  return (
    <div className="flex h-full flex-col overflow-hidden bg-[var(--bg-canvas)]">
      <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-4">
        <h1 className="text-base font-semibold text-[var(--text-primary)]">
          Kanal Pesan &amp; Multi-Instance
        </h1>
        <p className="text-xs text-[var(--text-muted)]">
          Arsitektur adapter memisahkan kanal WhatsApp dan LINE dari mesin RAG.
          Banyak nomor dapat ditautkan dalam satu server VPS.
        </p>
      </header>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-3xl space-y-3">
          {channels.map((ch) => {
            const status = STATUS_BADGE[ch.status];
            return (
              <div
                key={ch.id}
                className="flex flex-col gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                      {CHANNEL_TITLE[ch.channel]}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-[11px] font-medium ${status.className}`}
                    >
                      {status.label}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1 font-[family-name:var(--font-mono)]">
                      <Smartphone
                        className="h-3.5 w-3.5 text-[var(--text-muted)]"
                        strokeWidth={1.75}
                      />
                      {ch.instanceName} ({ch.phoneOrId})
                    </span>
                    <span className="inline-flex items-center gap-1 font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-muted)]">
                      <Webhook className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {ch.webhookUrl}
                    </span>
                  </div>
                </div>

                {ch.channel === "whatsapp_evolution" && (
                  <button
                    type="button"
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  >
                    <QrCode className="h-3.5 w-3.5" strokeWidth={1.75} />
                    QR / Pairing
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
