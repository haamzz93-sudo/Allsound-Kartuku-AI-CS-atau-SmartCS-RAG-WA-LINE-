"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  LogIn,
  Lock,
  Mail,
  Eye,
  EyeOff,
  KeyRound,
  X,
} from "lucide-react";
import { PublicIslandHeader } from "@/components/PublicIslandHeader";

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
  const [showPassword, setShowPassword] = useState(false);
  const [rememberEmail, setRememberEmail] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Request ubah password (ACC admin)
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetNewPw, setResetNewPw] = useState("");
  const [resetReason, setResetReason] = useState("");
  const [showResetPw, setShowResetPw] = useState(false);
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetBusy, setResetBusy] = useState(false);

  useEffect(() => {
    const savedEmail = window.localStorage.getItem("smartcs_saved_email");
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberEmail(true);
    }
  }, []);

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
      if (rememberEmail) {
        window.localStorage.setItem("smartcs_saved_email", email.trim());
      } else {
        window.localStorage.removeItem("smartcs_saved_email");
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError(null);
    setResetNotice(null);
    if (!resetEmail.trim() || resetNewPw.length < 6) {
      setResetError("Isi email yang valid dan password baru minimal 6 karakter.");
      return;
    }
    setResetBusy(true);
    try {
      const res = await fetch("/api/auth/password-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: resetEmail.trim(),
          newPassword: resetNewPw,
          reason: resetReason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResetError(data.error ?? "Gagal mengirim permintaan.");
        return;
      }
      setResetNotice(data.message ?? "Permintaan terkirim, menunggu ACC admin.");
      setResetNewPw("");
      setResetReason("");
    } catch {
      setResetError("Tidak dapat terhubung ke server.");
    } finally {
      setResetBusy(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword("admin123");
    setError(null);
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-clip bg-[#f6f8f8]">
      {/* Nano Banana Liquid Glass Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-cover bg-center opacity-70"
        style={{ backgroundImage: "url('/images/glass-backdrop.jpg')" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-gradient-to-b from-white/55 via-white/35 to-[#eef3f2]/80"
      />

      <PublicIslandHeader variant="login" />

      <div className="animate-panel-fade relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-center space-y-4 px-5 py-8">
        <Link
          href="/"
          className="group inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft
            className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5"
            strokeWidth={1.75}
          />
          Kembali ke beranda
        </Link>

        <div className="liquid-glass space-y-5 rounded-2xl p-6">
          <div className="flex items-center gap-3">
            <img
              src="/images/smartcs-logo.jpg"
              alt="Logo SmartCS RAG"
              className="h-10 w-10 rounded-xl border border-white/80 object-cover shadow-sm"
            />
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
                  className="w-full rounded-xl border border-white/85 bg-white/75 py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none backdrop-blur-md focus:border-[var(--accent)] focus:bg-white/95 focus:ring-2 focus:ring-[var(--accent)]/15"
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
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-white/85 bg-white/75 py-2 pl-9 pr-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none backdrop-blur-md focus:border-[var(--accent)] focus:bg-white/95 focus:ring-2 focus:ring-[var(--accent)]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                  className="absolute right-2 top-1.5 flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-black/5 hover:text-[var(--text-primary)]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2 text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={rememberEmail}
                  onChange={(e) => setRememberEmail(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[var(--accent)]"
                />
                Ingat email saya
              </label>
              <button
                type="button"
                onClick={() => {
                  setResetEmail(email);
                  setResetNotice(null);
                  setResetError(null);
                  setShowResetModal(true);
                }}
                className="font-medium text-[var(--accent)] hover:underline"
              >
                Request ubah password?
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="group liquid-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <LogIn
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                strokeWidth={1.75}
              />
              {submitting ? "Memeriksa akun..." : "Masuk"}
            </button>
          </form>
        </div>

        {/* Local demo quick-fill accounts */}
        <div className="liquid-glass rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-[var(--text-primary)]">
            Akun Demo Lokal (password:{" "}
            <span className="font-[family-name:var(--font-mono)]">admin123</span>)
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

      {/* Modal Request Ubah Password -> Sinkron ke Admin (Akun & Role) */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-sm">
          <div className="animate-dropdown-in liquid-glass w-full max-w-sm space-y-4 rounded-2xl p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                  <KeyRound className="h-4 w-4" strokeWidth={1.75} />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    Request Ubah Password
                  </h2>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Password baru aktif setelah di-ACC admin.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                aria-label="Tutup modal"
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-black/5"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            {resetError && (
              <p className="rounded-lg bg-[var(--danger-bg)] px-3 py-2 text-xs text-[var(--danger-ink)]">
                {resetError}
              </p>
            )}
            {resetNotice && (
              <p className="rounded-lg bg-[var(--accent-soft)] px-3 py-2 text-xs text-[var(--accent)]">
                {resetNotice}
              </p>
            )}

            <form onSubmit={handlePasswordRequest} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-primary)]">
                  Email Akun
                </label>
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="nama@toko.com"
                  className="w-full rounded-xl border border-white/85 bg-white/80 px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-primary)]">
                  Password Baru (min. 6 karakter)
                </label>
                <div className="relative">
                  <input
                    type={showResetPw ? "text" : "password"}
                    required
                    minLength={6}
                    value={resetNewPw}
                    onChange={(e) => setResetNewPw(e.target.value)}
                    placeholder="Password baru"
                    className="w-full rounded-xl border border-white/85 bg-white/80 py-2 pl-3 pr-9 text-xs outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPw((v) => !v)}
                    className="absolute right-2 top-1.5 flex h-6 w-6 items-center justify-center rounded text-[var(--text-muted)]"
                  >
                    {showResetPw ? (
                      <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                    ) : (
                      <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                    )}
                  </button>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-primary)]">
                  Alasan (opsional)
                </label>
                <input
                  type="text"
                  value={resetReason}
                  onChange={(e) => setResetReason(e.target.value)}
                  placeholder="Mis. lupa password / pergantian CS"
                  className="w-full rounded-xl border border-white/85 bg-white/80 px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                />
              </div>
              <button
                type="submit"
                disabled={resetBusy}
                className="liquid-btn-primary w-full rounded-xl py-2 text-xs font-medium disabled:opacity-60"
              >
                {resetBusy ? "Mengirim..." : "Kirim Request ke Admin"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
