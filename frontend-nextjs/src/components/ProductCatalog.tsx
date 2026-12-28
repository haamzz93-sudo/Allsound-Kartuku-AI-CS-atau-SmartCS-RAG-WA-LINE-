"use client";

import { useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import type { Product } from "@/lib/types";

interface ProductCatalogProps {
  products: Product[];
}

export function ProductCatalog({ products }: ProductCatalogProps) {
  const [query, setQuery] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [lastNotice, setLastNotice] = useState<string | null>(null);

  const filtered = products.filter((p) => {
    const q = query.trim().toLowerCase();
    return (
      q === "" ||
      p.sku.toLowerCase().includes(q) ||
      p.name.toLowerCase().includes(q) ||
      p.nameZh.toLowerCase().includes(q)
    );
  });

  const handleManualSync = () => {
    setSyncing(true);
    setLastNotice(null);
    setTimeout(() => {
      setSyncing(false);
      setLastNotice(
        "Simulasi sinkronisasi selesai. Pada VPS, tombol ini memanggil GET /products dari API mitra (IP whitelist) dan memperbarui indeks Qdrant."
      );
    }, 600);
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[var(--bg-canvas)]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-4">
        <div>
          <h1 className="text-base font-semibold text-[var(--text-primary)]">
            Katalog Produk &amp; Sinkronisasi API
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Sumber kebenaran stok di MySQL. Produk dengan stok 0 tidak akan
            dibalas otomatis oleh bot.
          </p>
        </div>
        <button
          type="button"
          onClick={handleManualSync}
          disabled={syncing}
          className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 py-2 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
            strokeWidth={1.75}
          />
          {syncing ? "Menyinkronkan..." : "Sync API Mitra"}
        </button>
      </header>

      <div className="flex-1 overflow-y-auto p-6">
        {lastNotice && (
          <div className="mb-4 rounded-md border border-[var(--accent)]/25 bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs text-[var(--accent)]">
            {lastNotice}
          </div>
        )}

        <div className="mb-4 max-w-sm relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-[var(--text-muted)]"
            strokeWidth={1.75}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari SKU, nama Indonesia, atau Mandarin..."
            className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
          />
        </div>

        <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11px] font-medium text-[var(--text-muted)]">
                <th className="px-4 py-2.5">SKU</th>
                <th className="px-4 py-2.5">Nama Produk</th>
                <th className="px-4 py-2.5">Nama Mandarin</th>
                <th className="px-4 py-2.5">Kategori</th>
                <th className="px-4 py-2.5 text-right">Harga (NT$)</th>
                <th className="px-4 py-2.5 text-right">Stok</th>
                <th className="px-4 py-2.5">Terakhir Sync</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-[var(--text-muted)]"
                  >
                    Tidak ada produk yang sesuai pencarian.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-[var(--bg-canvas)]/60">
                    <td className="px-4 py-3 font-[family-name:var(--font-mono)] font-medium text-[var(--text-primary)]">
                      {p.sku}
                    </td>
                    <td className="px-4 py-3 text-[var(--text-primary)]">
                      {p.name}
                    </td>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">
                      {p.nameZh}
                    </td>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">
                      {p.category}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-[family-name:var(--font-mono)] text-[var(--text-primary)]">
                      {p.priceTwd.toLocaleString("id-ID")}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <span
                        className={`inline-block rounded px-2 py-0.5 font-[family-name:var(--font-mono)] text-[11px] font-medium ${
                          p.stock > 0
                            ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "bg-[var(--warn-bg)] text-[var(--warn-ink)]"
                        }`}
                      >
                        {p.stock > 0 ? p.stock : "0 (Skip)"}
                      </span>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-[var(--text-muted)]">
                      {p.lastSyncedAt}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
