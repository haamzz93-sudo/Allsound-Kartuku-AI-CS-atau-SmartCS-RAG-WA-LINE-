"use client";

import { useState, useEffect } from "react";
import { Save } from "lucide-react";
import { CustomSelect } from "@/components/CustomSelect";
import type { Tenant, UserAccount } from "@/lib/types";

interface PromptSettingsProps {
  tenant: Tenant;
  users: UserAccount[];
  onSaveTenant: (updated: Tenant) => void;
  onSaveUserPrompt: (userId: number, customSystemPrompt: string) => void;
}

export function PromptSettings({
  tenant,
  users,
  onSaveTenant,
  onSaveUserPrompt,
}: PromptSettingsProps) {
  const [target, setTarget] = useState<string>("tenant");
  const [prompt, setPrompt] = useState(tenant.systemPrompt);
  const [minSimilarity, setMinSimilarity] = useState(tenant.minSimilarity);
  const [replyDelayMs, setReplyDelayMs] = useState(tenant.replyDelayMs);
  const [skipOos, setSkipOos] = useState(tenant.skipWhenOutOfStock);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const tenantUsers = users.filter(
    (u) => u.tenantId === tenant.id || u.tenantId === null
  );

  useEffect(() => {
    setTarget("tenant");
    setPrompt(tenant.systemPrompt);
    setMinSimilarity(tenant.minSimilarity);
    setReplyDelayMs(tenant.replyDelayMs);
    setSkipOos(tenant.skipWhenOutOfStock);
    setSavedNotice(null);
  }, [tenant]);

  const handleTargetChange = (nextTarget: string) => {
    setTarget(nextTarget);
    setSavedNotice(null);
    if (nextTarget === "tenant") {
      setPrompt(tenant.systemPrompt);
    } else {
      const user = tenantUsers.find((u) => String(u.id) === nextTarget);
      setPrompt(user?.customSystemPrompt || tenant.systemPrompt);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (target === "tenant") {
      onSaveTenant({
        ...tenant,
        systemPrompt: prompt,
        minSimilarity,
        replyDelayMs,
        skipWhenOutOfStock: skipOos,
      });
      setSavedNotice("Prompt default tenant diperbarui (sesi lokal).");
    } else {
      const userId = Number(target);
      const user = tenantUsers.find((u) => u.id === userId);
      onSaveUserPrompt(userId, prompt);
      setSavedNotice(
        `Prompt khusus untuk ${user?.name ?? "akun"} diperbarui (sesi lokal).`
      );
    }
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[var(--bg-canvas)]">
      <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-4">
        <h1 className="text-base font-semibold text-[var(--text-primary)]">
          Pengaturan System Prompt &amp; Guardrail RAG
        </h1>
        <p className="text-xs text-[var(--text-muted)]">
          Atur prompt default per toko (tenant) atau override khusus per akun CS.
        </p>
      </header>

      <div className="flex-1 overflow-y-auto p-6">
        <form
          onSubmit={handleSubmit}
          className="max-w-2xl space-y-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
        >
          <div>
            <label
              htmlFor="prompt-target"
              className="block text-xs font-semibold text-[var(--text-primary)]"
            >
              Target Konfigurasi Prompt
            </label>
            <div className="mt-1.5">
              <CustomSelect
                id="prompt-target"
                value={target}
                onChange={handleTargetChange}
                options={[
                  {
                    value: "tenant",
                    label: `Default Tenant — ${tenant.name}`,
                    hint: "Berlaku untuk seluruh instance tanpa override",
                  },
                  ...tenantUsers.map((u) => ({
                    value: String(u.id),
                    label: `Override Akun — ${u.name}`,
                    hint: `${u.role} · ${u.assignedInstance || "tanpa instance"}`,
                  })),
                ]}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="system-prompt"
              className="block text-xs font-semibold text-[var(--text-primary)]"
            >
              System Prompt CS
            </label>
            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
              Instruksi gaya bahasa, sapaan, dan batasan jawaban bot.
            </p>
            <textarea
              id="system-prompt"
              rows={5}
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                setSavedNotice(null);
              }}
              className="mt-2 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm leading-relaxed text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] focus:ring-2 focus:ring-[var(--accent)]/15"
            />
          </div>

          {target === "tenant" && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="min-sim"
                    className="block text-xs font-semibold text-[var(--text-primary)]"
                  >
                    Ambang Kemiripan Vektor (0.50 – 0.95)
                  </label>
                  <input
                    id="min-sim"
                    type="number"
                    step="0.01"
                    min="0.5"
                    max="0.95"
                    value={minSimilarity}
                    onChange={(e) => {
                      setMinSimilarity(Number(e.target.value));
                      setSavedNotice(null);
                    }}
                    className="mt-1.5 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 font-[family-name:var(--font-mono)] text-sm tabular-nums text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reply-delay"
                    className="block text-xs font-semibold text-[var(--text-primary)]"
                  >
                    Jeda Ketik Natural (ms)
                  </label>
                  <input
                    id="reply-delay"
                    type="number"
                    step="250"
                    min="500"
                    max="10000"
                    value={replyDelayMs}
                    onChange={(e) => {
                      setReplyDelayMs(Number(e.target.value));
                      setSavedNotice(null);
                    }}
                    className="mt-1.5 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 font-[family-name:var(--font-mono)] text-sm tabular-nums text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-xs">
                <input
                  type="checkbox"
                  checked={skipOos}
                  onChange={(e) => {
                    setSkipOos(e.target.checked);
                    setSavedNotice(null);
                  }}
                  className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
                />
                <span>
                  <strong className="block text-[var(--text-primary)]">
                    Jangan balas otomatis jika produk tidak ada atau stok 0
                  </strong>
                  <span className="text-[var(--text-secondary)]">
                    Chat akan ditandai sebagai Perlu Admin agar tim toko bisa
                    menindaklanjuti secara manual.
                  </span>
                </span>
              </label>
            </>
          )}

          <div className="flex items-center justify-between pt-1">
            {savedNotice ? (
              <span className="text-xs font-medium text-[var(--accent)]">
                {savedNotice}
              </span>
            ) : (
              <span />
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <Save className="h-3.5 w-3.5" strokeWidth={1.75} />
              Simpan Perubahan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
