"use client";

import { useState, useEffect } from "react";
import { Save, Plus, Trash2, Languages } from "lucide-react";
import { CustomSelect } from "@/components/CustomSelect";
import type { StyleExample, StyleLanguage, Tenant, UserAccount } from "@/lib/types";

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

  // Training Gaya Bahasa (Few-Shot Examples) state
  const [examples, setExamples] = useState<StyleExample[]>([]);
  const [exLang, setExLang] = useState<StyleLanguage>("id");
  const [exCustomer, setExCustomer] = useState("");
  const [exAdmin, setExAdmin] = useState("");
  const [exBusy, setExBusy] = useState(false);
  const [exNotice, setExNotice] = useState<string | null>(null);

  const LANG_META: Record<StyleLanguage, string> = {
    id: "Indonesia",
    jv: "Jawa",
    "zh-TW": "Mandarin Taiwan",
    mix: "Campuran",
  };

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/training?tenantId=${tenant.id}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { data: [] }))
      .then((json: { data?: StyleExample[] }) => {
        if (!cancelled) setExamples(json.data ?? []);
      })
      .catch(() => {
        if (!cancelled) setExamples([]);
      });
    return () => {
      cancelled = true;
    };
  }, [tenant.id]);

  const handleAddExample = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exCustomer.trim() || !exAdmin.trim() || exBusy) return;
    setExBusy(true);
    setExNotice(null);
    try {
      const res = await fetch("/api/training", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: tenant.id,
          languageTag: exLang,
          customerMessage: exCustomer.trim(),
          adminReply: exAdmin.trim(),
        }),
      });
      if (!res.ok) {
        setExNotice("Gagal menyimpan contoh training.");
        return;
      }
      const { data } = (await res.json()) as { data: StyleExample };
      setExamples((prev) => [data, ...prev]);
      setExCustomer("");
      setExAdmin("");
      setExNotice("Contoh training tersimpan & langsung dipakai bot.");
    } finally {
      setExBusy(false);
    }
  };

  const handleDeleteExample = async (id: number) => {
    const res = await fetch(`/api/training?id=${id}`, { method: "DELETE" });
    if (!res.ok) return;
    setExamples((prev) => prev.filter((item) => item.id !== id));
  };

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
    <div className="flex h-full flex-col overflow-hidden bg-transparent">
      <header className="liquid-panel border-b border-[var(--border-soft)] px-6 py-4">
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
          className="liquid-glass max-w-2xl space-y-5 rounded-2xl p-6"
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
              className="liquid-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <Save className="h-3.5 w-3.5" strokeWidth={1.75} />
              Simpan Perubahan
            </button>
          </div>
        </form>

        {/* Few-Shot Style Training (Indonesia, Jawa, Mandarin Taiwan, Campuran) */}
        <section className="liquid-glass mt-6 max-w-2xl space-y-4 rounded-2xl p-6">
          <div className="flex items-start gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Languages className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Training Gaya Bahasa CS (Few-Shot)
              </h2>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
                Masukkan contoh pertanyaan pelanggan dan cara admin CS Taiwan membalasnya
                secara manual (Indonesia, Jawa, Mandarin Taiwan, atau campuran). Bot akan
                otomatis meniru nada &amp; bahasanya, namun harga/stok tetap dikunci ke database.
              </p>
            </div>
          </div>

          <form onSubmit={handleAddExample} className="space-y-3 rounded-xl border border-white/80 bg-white/45 p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="ex-lang"
                  className="mb-1 block text-[11px] font-semibold text-[var(--text-primary)]"
                >
                  Bahasa
                </label>
                <CustomSelect
                  id="ex-lang"
                  value={exLang}
                  onChange={(v) => setExLang(v as StyleLanguage)}
                  options={[
                    { value: "id", label: "Indonesia", hint: "Santai / CS" },
                    { value: "jv", label: "Jawa", hint: "Ngoko / Krama" },
                    { value: "zh-TW", label: "Mandarin Taiwan", hint: "繁體中文" },
                    { value: "mix", label: "Campuran", hint: "Indo–Jawa–TW" },
                  ]}
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="ex-customer"
                  className="mb-1 block text-[11px] font-semibold text-[var(--text-primary)]"
                >
                  Contoh Pesan Pelanggan
                </label>
                <input
                  id="ex-customer"
                  type="text"
                  value={exCustomer}
                  onChange={(e) => {
                    setExCustomer(e.target.value);
                    setExNotice(null);
                  }}
                  placeholder="Mis. Mas, charger 20W isih ono ora? Piro?"
                  className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="ex-admin"
                className="mb-1 block text-[11px] font-semibold text-[var(--text-primary)]"
              >
                Contoh Balasan Admin Asli (Bahasa yang Diinginkan)
              </label>
              <textarea
                id="ex-admin"
                rows={2}
                value={exAdmin}
                onChange={(e) => {
                  setExAdmin(e.target.value);
                  setExNotice(null);
                }}
                placeholder="Mis. Isih ready, Mas! Regane sesuai katalog ya, yen arep order kabari wae."
                className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs leading-relaxed text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              {exNotice ? (
                <span className="text-[11px] font-medium text-[var(--accent)]">
                  {exNotice}
                </span>
              ) : (
                <span className="text-[11px] text-[var(--text-muted)]">
                  Maksimal 8 contoh terbaru otomatis dikirim ke Gemini.
                </span>
              )}
              <button
                type="submit"
                disabled={exBusy || !exCustomer.trim() || !exAdmin.trim()}
                className="liquid-btn-dark inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium text-white disabled:opacity-45"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                Tambah Contoh
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {examples.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[var(--border-hairline)] p-4 text-center text-xs text-[var(--text-muted)]">
                Belum ada contoh gaya bahasa untuk toko ini.
              </p>
            ) : (
              examples.map((ex) => (
                <div
                  key={ex.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-white/80 bg-white/55 p-3 text-xs"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent)]">
                        {LANG_META[ex.languageTag] ?? ex.languageTag}
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)]">
                        {ex.createdAt}
                      </span>
                    </div>
                    <p className="text-[var(--text-secondary)]">
                      <strong className="text-[var(--text-primary)]">Pelanggan:</strong>{" "}
                      {ex.customerMessage}
                    </p>
                    <p className="text-[var(--text-secondary)]">
                      <strong className="text-[var(--accent)]">Admin:</strong>{" "}
                      {ex.adminReply}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteExample(ex.id)}
                    aria-label="Hapus contoh training"
                    className="liquid-btn flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--danger-ink)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
