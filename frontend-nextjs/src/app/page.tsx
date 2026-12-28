import Link from "next/link";
import { ArrowRight, ShieldCheck, MessageSquare, Layers } from "lucide-react";

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "RAG & Validasi Stok Ketat",
    body: "Setiap jawaban dicocokkan langsung dengan API produk dan stok di database. Jika barang kosong atau tidak ditemukan, bot diam dan mengalihkan ke admin.",
  },
  {
    icon: MessageSquare,
    title: "Multi-Kanal WhatsApp & LINE",
    body: "Arsitektur adapter memisahkan kanal pesan dari mesin RAG. Mulai dari Evolution API di WhatsApp dan siap diperluas ke LINE Messenger Taiwan.",
  },
  {
    icon: Layers,
    title: "Siap SaaS & RBAC",
    body: "Isolasi data berbasis tenant_id dengan tiga peran terpisah (Super Admin, Admin Toko, dan Agen CS) serta override system prompt per akun.",
  },
];

export default function LandingPage() {
  return (
    <div className="glass-stage flex min-h-screen w-screen flex-col overflow-y-auto">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 px-5 pt-4">
        <div className="liquid-glass mx-auto flex h-14 max-w-5xl items-center justify-between rounded-2xl px-4">
          <div className="flex items-center gap-2.5">
            <div className="liquid-btn-dark flex h-8 w-8 items-center justify-center rounded-xl text-xs font-semibold text-white">
              SC
            </div>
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
            className="liquid-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            Masuk
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Link>
        </div>
      </header>

      {/* Hero */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-5 py-14">
        <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <h1 className="text-3xl font-semibold leading-tight tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Layanan pelanggan otomatis berbasis RAG untuk WhatsApp &amp; LINE.
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]">
              Dashboard web bergaya WhatsApp Web yang terhubung langsung ke API
              produk mitra, membalas pertanyaan pelanggan secara akurat, dan
              menandai chat stok kosong agar ditangani admin.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/login"
                className="liquid-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                Masuk ke Dashboard
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </Link>
              <Link
                href="/dashboard"
                className="liquid-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                Cek Sesi Aktif
              </Link>
            </div>
          </div>

          {/* Crisp single-exchange chat preview */}
          <div className="lg:col-span-5">
            <div className="liquid-glass space-y-3 rounded-2xl p-5">
              <div className="flex items-center justify-between border-b border-[var(--border-soft)] pb-3">
                <div>
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    Contoh Alur Balasan RAG
                  </p>
                  <p className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--text-muted)]">
                    WA · allsound-main
                  </p>
                </div>
                <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent)]">
                  Bot Aktif
                </span>
              </div>

              <div className="flex flex-col items-start">
                <div className="liquid-bubble-in max-w-[88%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed text-[var(--text-primary)]">
                  Kak, charger USB-C 20W kode AS-CHG-20W masih ready?
                </div>
                <span className="mt-1 px-1 text-[10px] text-[var(--text-muted)]">
                  Pelanggan · 21:14
                </span>
              </div>

              <div className="flex flex-col items-end">
                <div className="liquid-bubble-bot max-w-[90%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed text-[var(--text-primary)]">
                  Halo Kak, AS-CHG-20W ready 18 unit dengan harga NT$ 290. Mau
                  dibantu catat pesanannya?
                </div>
                <span className="mt-1 px-1 text-[10px] text-[var(--text-muted)]">
                  Bot RAG · Skor 0.91
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Core capabilities */}
        <section className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="liquid-card rounded-2xl p-5">
              <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/80 bg-white/60 text-[var(--accent)]">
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

      <footer className="px-5 pb-6 text-center text-[11px] text-[var(--text-muted)]">
        SmartCS RAG · Allsound &amp; Kartuku Taiwan · Multi-Tenant Console
      </footer>
    </div>
  );
}
