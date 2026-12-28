"use client";

import { useEffect, useState } from "react";
import {
  Check,
  ChevronDown,
  Code2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";

interface EnvEntry {
  key: string;
  value: string;
  maskedValue: string;
  isConfigured: boolean;
  category: string;
  label: string;
  howToGet: string;
  steps: string[];
  setupUrl?: string;
  isSecret: boolean;
  canGenerate?: "hex" | "laravel_key" | "password";
}

function generateSecretValue(mode: "hex" | "laravel_key" | "password"): string {
  const bytes = new Uint8Array(mode === "password" ? 18 : 32);
  crypto.getRandomValues(bytes);
  if (mode === "laravel_key") {
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    return `base64:${btoa(bin)}`;
  }
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, mode === "password" ? 24 : 32);
}

export function EnvConfigPanel() {
  const [entries, setEntries] = useState<EnvEntry[]>([]);
  const [rawEnv, setRawEnv] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const [expandedGuides, setExpandedGuides] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [showRaw, setShowRaw] = useState(false);
  const [rawUnmasked, setRawUnmasked] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");

  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState("");
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  const loadEnv = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/env", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
      setEntries(data.entries ?? []);
      setRawEnv(data.rawEnv ?? "");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat konfigurasi .env."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEnv();
  }, []);

  const categories = [
    "ALL",
    ...Array.from(new Set(entries.map((e) => e.category))),
  ];

  const filtered = entries.filter(
    (e) => categoryFilter === "ALL" || e.category === categoryFilter
  );

  const configuredCount = entries.filter((e) => e.isConfigured).length;

  const maskedRawEnv = rawEnv
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) return line;
      const eq = trimmed.indexOf("=");
      if (eq <= 0) return line;
      const k = trimmed.slice(0, eq).trim();
      const matched = entries.find((e) => e.key === k);
      if (matched && matched.isSecret && matched.value) {
        return `${k}=${matched.maskedValue}`;
      }
      return line;
    })
    .join("\n");

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKey.trim()) return;
    setNotice(null);
    setError(null);
    const res = await fetch("/api/env", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: newKey, value: newValue }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Gagal menambah variabel.");
      return;
    }
    setEntries(data.entries ?? []);
    setRawEnv(data.rawEnv ?? "");
    setNotice(`Variabel ${newKey.trim().toUpperCase()} disimpan ke .env.`);
    setNewKey("");
    setNewValue("");
    setShowAddForm(false);
  };

  const handleGenerate = async (entry: EnvEntry) => {
    if (!entry.canGenerate) return;
    const generated = generateSecretValue(entry.canGenerate);
    setNotice(null);
    setError(null);
    const res = await fetch("/api/env", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: entry.key, value: generated }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Gagal men-generate nilai acak.");
      return;
    }
    setEntries(data.entries ?? []);
    setRawEnv(data.rawEnv ?? "");
    setNotice(`${entry.key} berhasil di-generate acak dan disimpan ke .env.`);
  };

  const handleSaveEdit = async (key: string) => {
    setNotice(null);
    setError(null);
    const res = await fetch("/api/env", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, value: editingValue }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Gagal memperbarui variabel.");
      return;
    }
    setEntries(data.entries ?? []);
    setRawEnv(data.rawEnv ?? "");
    setEditingKey(null);
    setNotice(`Nilai ${key} berhasil diperbarui di file .env lokal.`);
  };

  const handleDelete = async (key: string) => {
    setNotice(null);
    setError(null);
    const res = await fetch("/api/env", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Gagal menghapus variabel.");
      return;
    }
    setEntries(data.entries ?? []);
    setRawEnv(data.rawEnv ?? "");
    setConfirmDeleteKey(null);
    setNotice(`Variabel ${key} dihapus dari file .env.`);
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-transparent">
      <header className="liquid-panel flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-soft)] px-6 py-4">
        <div>
          <h1 className="text-base font-semibold text-[var(--text-primary)]">
            Konfigurasi Env &amp; API Keys (Super Admin)
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Kelola isi file <span className="font-[family-name:var(--font-mono)]">.env</span> lokal langsung dari dashboard ·{" "}
            <span className="tabular-nums font-medium text-[var(--accent)]">
              {configuredCount}/{entries.length} terisi
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowRaw((p) => !p)}
            className="liquid-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
          >
            <Code2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            {showRaw ? "Tutup Kode .env" : "Lihat Kode .env"}
          </button>
          <button
            type="button"
            onClick={() => {
              setShowAddForm((p) => !p);
              setNotice(null);
            }}
            className="liquid-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
            Tambah Variabel
          </button>
        </div>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto p-6">
        {error && (
          <div className="rounded-xl border border-[var(--danger-ink)]/20 bg-[var(--danger-bg)] px-3.5 py-2.5 text-xs text-[var(--danger-ink)]">
            {error}
          </div>
        )}
        {notice && (
          <div className="rounded-xl border border-[var(--accent)]/25 bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs text-[var(--accent)]">
            {notice}
          </div>
        )}

        {/* Raw .env code viewer */}
        {showRaw && (
          <div className="liquid-glass animate-dropdown-in rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                Preview Isi File <span className="font-[family-name:var(--font-mono)]">.env</span> (gitignored)
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRawUnmasked((p) => !p)}
                  className="liquid-btn inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)]"
                >
                  {rawUnmasked ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Sembunyikan Secret
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Tampilkan Asli
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy("__RAW__", rawEnv)}
                  className="liquid-btn inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)]"
                >
                  {copiedKey === "__RAW__" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={2} />
                      Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Salin Kode .env
                    </>
                  )}
                </button>
              </div>
            </div>
            <pre className="max-h-72 overflow-auto rounded-xl border border-white/80 bg-[#171717] p-4 font-[family-name:var(--font-mono)] text-[11px] leading-relaxed text-[#e7e9eb]">
              {rawUnmasked ? rawEnv : maskedRawEnv}
            </pre>
          </div>
        )}

        {/* Add new env variable form */}
        {showAddForm && (
          <form
            onSubmit={handleAdd}
            className="liquid-glass animate-dropdown-in rounded-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Tambah / Timpa Variabel Env
              </h2>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-white/60"
                aria-label="Tutup form"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={newKey}
                onChange={(e) => setNewKey(e.target.value)}
                placeholder="NAMA_VARIABEL (mis. OPENAI_API_KEY)"
                className="rounded-xl border border-white/85 bg-white/75 px-3 py-2 font-[family-name:var(--font-mono)] text-xs outline-none focus:border-[var(--accent)]"
              />
              <input
                type="text"
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                placeholder="Nilai variabel..."
                className="rounded-xl border border-white/85 bg-white/75 px-3 py-2 font-[family-name:var(--font-mono)] text-xs outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="liquid-btn rounded-lg px-3 py-1.5 text-xs font-medium"
              >
                Batal
              </button>
              <button
                type="submit"
                className="liquid-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium"
              >
                <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                Simpan ke .env
              </button>
            </div>
          </form>
        )}

        {/* Category filter chips */}
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                categoryFilter === cat
                  ? "liquid-btn-dark"
                  : "liquid-btn text-[var(--text-secondary)]"
              }`}
            >
              {cat === "ALL" ? "Semua" : cat}
            </button>
          ))}
        </div>

        {/* Entries list */}
        {loading ? (
          <div className="py-10 text-center text-xs text-[var(--text-muted)]">
            Membaca file .env...
          </div>
        ) : (
          <div className="space-y-2.5">
            {filtered.map((item) => {
              const isRevealed = revealedKeys[item.key] ?? false;
              const isEditing = editingKey === item.key;

              return (
                <div key={item.key} className="liquid-card rounded-2xl p-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <code className="font-[family-name:var(--font-mono)] text-xs font-semibold text-[var(--text-primary)]">
                          {item.key}
                        </code>
                        <span className="rounded bg-white/70 px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)] border border-white/80">
                          {item.category}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                            item.isConfigured
                              ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                              : "bg-[var(--warn-bg)] text-[var(--warn-ink)]"
                          }`}
                        >
                          {item.isConfigured ? "Terisi" : "Belum Diisi"}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                        <span>{item.howToGet}</span>
                        {item.setupUrl && (
                          <a
                            href={item.setupUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 font-medium text-[var(--accent)] hover:underline"
                          >
                            Buka console
                            <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedGuides((prev) => ({
                              ...prev,
                              [item.key]: !prev[item.key],
                            }))
                          }
                          className="inline-flex items-center gap-0.5 rounded-md border border-white/80 bg-white/55 px-2 py-0.5 text-[10px] font-medium text-[var(--text-primary)] hover:bg-white/85"
                        >
                          Cara ambil &amp; setup
                          <ChevronDown
                            className={`h-3 w-3 transition-transform ${
                              expandedGuides[item.key] ? "rotate-180" : ""
                            }`}
                            strokeWidth={1.75}
                          />
                        </button>
                      </div>

                      {expandedGuides[item.key] && (
                        <ol className="animate-dropdown-in mt-1.5 list-decimal space-y-1 rounded-xl border border-white/85 bg-white/60 py-2.5 pl-7 pr-3 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                          {item.steps.map((step, idx) => (
                            <li key={idx}>{step}</li>
                          ))}
                        </ol>
                      )}

                      {isEditing ? (
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={editingValue}
                            onChange={(e) => setEditingValue(e.target.value)}
                            className="min-w-[220px] flex-1 rounded-lg border border-[var(--accent)] bg-white/90 px-3 py-1.5 font-[family-name:var(--font-mono)] text-xs outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(item.key)}
                            className="liquid-btn-primary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium"
                          >
                            <Check className="h-3.5 w-3.5" strokeWidth={2} />
                            Simpan
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingKey(null)}
                            className="liquid-btn rounded-lg px-3 py-1.5 text-xs font-medium"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <p className="mt-1 break-all rounded-lg border border-white/80 bg-white/55 px-2.5 py-1.5 font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-primary)]">
                          {!item.value
                            ? "(kosong)"
                            : item.isSecret && !isRevealed
                              ? item.maskedValue
                              : item.value}
                        </p>
                      )}
                    </div>

                    {!isEditing && (
                      <div className="flex shrink-0 items-center gap-1">
                        {item.canGenerate && (
                          <button
                            type="button"
                            onClick={() => handleGenerate(item)}
                            title="Generate nilai acak aman otomatis"
                            className="liquid-btn inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium text-[var(--accent)]"
                          >
                            <RefreshCw className="h-3 w-3" strokeWidth={1.75} />
                            Generate
                          </button>
                        )}
                        {item.isSecret && item.value && (
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedKeys((prev) => ({
                                ...prev,
                                [item.key]: !prev[item.key],
                              }))
                            }
                            title={isRevealed ? "Sembunyikan" : "Tampilkan nilai"}
                            className="liquid-btn flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)]"
                          >
                            {isRevealed ? (
                              <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                            ) : (
                              <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                            )}
                          </button>
                        )}
                        {item.value && (
                          <button
                            type="button"
                            onClick={() => handleCopy(item.key, item.value)}
                            title="Salin nilai"
                            className="liquid-btn flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)]"
                          >
                            {copiedKey === item.key ? (
                              <Check className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={2} />
                            ) : (
                              <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingKey(item.key);
                            setEditingValue(item.value);
                            setConfirmDeleteKey(null);
                          }}
                          title="Edit nilai"
                          className="liquid-btn flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)]"
                        >
                          <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </button>
                        {confirmDeleteKey === item.key ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDelete(item.key)}
                              className="rounded-lg bg-[var(--danger-bg)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--danger-ink)]"
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(null)}
                              className="liquid-btn rounded-lg px-2 py-1.5 text-[11px]"
                            >
                              Batal
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(item.key)}
                            title="Hapus variabel"
                            className="liquid-btn flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--danger-ink)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
