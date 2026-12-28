"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, LogIn, Lock, Mail } from "lucide-react";

const DEMO_ACCOUNTS = [
  {
    label: "Super Admin",
    desc: "Semua tenant & akun",
    email: "ilham@smartcs.local",
  },
  {
    label: "Admin Toko (Allsound)",
    desc: "Tenant Allsound & Kartuku",
    email: "anas@allsound.tw",
  },
  {
    label: "Agen CS (LINE)",
    desc: "Inbox & katalog read-only",
    email: "nadia@kartuku.tw",
  },
  {
    label: "Admin Pilot Madiun",
    desc: "Tenant UMKM Madiun",
    email: "umkm@madiun.demo",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Login gagal.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword("admin123");
    setError(null);
  };

  return (
    <div className="glass-stage flex min-h-screen w-screen flex-col items-center justify-center p-5 overflow-y-auto">
      <div className="w-full max-w-md space-y-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          Kembali ke beranda
        </Link>

        <div className="liquid-glass rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="liquid-btn-dark flex h-9 w-9 items-center justify-center rounded-xl text-xs font-semibold text-white">
              SC
            </div>
            <div>
              <h1 className="text-base font-semibold text-[var(--text-primary)]">
                Masuk ke SmartCS RAG
              </h1>
              <p className="text-xs text-[var(--text-muted)]">
                Role dan ruang toko menyesuaikan akun yang login.
              </p>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-[var(--danger-ink)]/20 bg-[var(--danger-bg)] px-3.5 py-2.5 text-xs text-[var(--danger-ink)]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="mb-1 block text-xs font-medium text-[var(--text-primary)]"
              >
                Email
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]"
                  strokeWidth={1.75}
                />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@toko.com"
                  className="w-full rounded-xl border border-white/85 bg-white/70 py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none backdrop-blur-md focus:border-[var(--accent)] focus:bg-white/90 focus:ring-2 focus:ring-[var(--accent)]/15"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1 block text-xs font-medium text-[var(--text-primary)]"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]"
                  strokeWidth={1.75}
                />
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-white/85 bg-white/70 py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none backdrop-blur-md focus:border-[var(--accent)] focus:bg-white/90 focus:ring-2 focus:ring-[var(--accent)]/15"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="liquid-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <LogIn className="h-4 w-4" strokeWidth={1.75} />
              {submitting ? "Memeriksa akun..." : "Masuk"}
            </button>
          </form>
        </div>

        {/* Local demo quick-fill accounts */}
        <div className="liquid-glass rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-[var(--text-primary)]">
            Akun Demo Lokal (password: <span className="font-[family-name:var(--font-mono)]">admin123</span>)
          </p>
          <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">
            Klik salah satu untuk mengisi form login secara cepat:
          </p>
          <div className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => fillDemo(acc.email)}
                className="rounded-xl border border-white/85 bg-white/55 px-2.5 py-2 text-left transition hover:bg-white/85"
              >
                <p className="text-[11px] font-semibold text-[var(--text-primary)]">
                  {acc.label}
                </p>
                <p className="truncate text-[10px] text-[var(--text-muted)]">
                  {acc.desc}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
