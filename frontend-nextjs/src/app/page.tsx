import Link from "next/link";
import {
  ArrowRight,
  ShieldCheck,
  MessageSquare,
  Layers,
  Sparkles,
  Database,
  Bell,
  QrCode,
  Globe,
  Cpu,
  Lock,
  Zap,
  CheckCircle2,
} from "lucide-react";
import { LiveChatDemo } from "@/components/LiveChatDemo";

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "RAG & Validasi Stok Ketat",
    body: "Setiap jawaban dicocokkan langsung dengan API produk dan stok di database. Jika barang kosong atau tidak ditemukan, bot diam dan mengalihkan ke admin.",
  },
  {
    icon: MessageSquare,
    title: "Multi-Kanal WhatsApp & LINE",
    body: "Arsitektur adapter memisahkan kanal pesan dari mesin RAG. Berjalan di WhatsApp (wa-bridge / Evolution API) dan siap terhubung ke LINE Official Account mitra.",
  },
  {
    icon: Layers,
    title: "Siap SaaS & RBAC",
    body: "Isolasi data berbasis tenant_id dengan tiga peran terpisah (Super Admin, Admin Toko, dan Agen CS), training gaya bahasa multibahasa, dan persetujuan ubah password.",
  },
];

const ECOSYSTEM_BADGES = [
  { label: "WhatsApp", icon: MessageSquare },
  { label: "LINE OA", icon: Globe },
  { label: "Gemini AI", icon: Sparkles },
  { label: "Vector RAG", icon: Cpu },
  { label: "Stock Guard", icon: ShieldCheck },
  { label: "SQLite / MySQL", icon: Database },
  { label: "Alert CS", icon: Bell },
  { label: "QR Pairing", icon: QrCode },
  { label: "API Auth", icon: Lock },
  { label: "24/7 VPS", icon: Zap },
];

export default function LandingPage() {
  return (
    <div className="relative flex min-h-screen w-screen flex-col overflow-x-hidden overflow-y-auto bg-[#f6f8f8]">
      {/* Nano Banana Liquid Glass Ribbon Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-cover bg-center opacity-70"
        style={{ backgroundImage: "url('/images/glass-backdrop.jpg')" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-gradient-to-b from-white/55 via-white/35 to-[#eef3f2]/80"
      />

      {/* Top Bar */}
      <header className="sticky top-0 z-20 px-4 pt-4 sm:px-6">
        <div className="liquid-glass mx-auto flex h-14 max-w-5xl items-center justify-between rounded-2xl px-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/images/smartcs-logo.jpg"
              alt="Logo SmartCS RAG"
              className="h-9 w-9 rounded-xl border border-white/80 object-cover shadow-sm"
            />
            <div className="leading-tight">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                SmartCS RAG
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                Allsound &amp; Kartuku Taiwan
              </p>
            </div>
          </div>
          <Link
            href="/login"
            className="group liquid-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            Masuk
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
              strokeWidth={1.75}
            />
          </Link>
        </div>
      </header>

      {/* Hero */}
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-12 sm:px-6 sm:py-16">
        <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="animate-panel-fade space-y-5 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/90 bg-white/70 px-3 py-1 text-[11px] font-medium text-[var(--accent)] shadow-sm backdrop-blur-md">
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
              Indonesia · Jawa · Mandarin Taiwan
            </div>

            <h1 className="text-3xl font-semibold leading-tight tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Layanan pelanggan otomatis berbasis RAG untuk WhatsApp &amp; LINE.
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]">
              Dashboard web bergaya WhatsApp Web yang terhubung langsung ke API
              produk mitra, membalas chat pelanggan dengan gaya bahasa toko
              sendiri, dan menandai stok kosong agar ditangani admin.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/login"
                className="group liquid-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                Masuk ke Dashboard
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                  strokeWidth={1.75}
                />
              </Link>
              <Link
                href="/dashboard"
                className="liquid-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                Cek Sesi Aktif
              </Link>
            </div>
          </div>

          {/* Animated Live Chat Demo */}
          <div className="animate-float-slow lg:col-span-6">
            <LiveChatDemo />
          </div>
        </section>

        {/* 10 Floating Ecosystem Badges */}
        <section className="mt-12">
          <p className="mb-3 text-center text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            Komponen Terintegrasi
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {ECOSYSTEM_BADGES.map(({ label, icon: Icon }, idx) => (
              <div
                key={label}
                className={`liquid-card inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] ${
                  idx % 2 === 0 ? "animate-float-slow" : "animate-float-alt"
                }`}
                style={{ animationDelay: `${idx * 0.25}s` }}
              >
                <Icon
                  className="h-3.5 w-3.5 text-[var(--accent)]"
                  strokeWidth={1.75}
                />
                <span>{label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Core capabilities */}
        <section className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="liquid-card rounded-2xl p-5">
              <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/80 bg-white/70 text-[var(--accent)]">
                <Icon className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                {title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                {body}
              </p>
            </div>
          ))}
        </section>
      </main>

      <footer className="relative z-10 px-5 pb-6 text-center text-[11px] text-[var(--text-muted)]">
        SmartCS RAG · Allsound &amp; Kartuku Taiwan · Multi-Tenant Console
      </footer>
    </div>
  );
}
