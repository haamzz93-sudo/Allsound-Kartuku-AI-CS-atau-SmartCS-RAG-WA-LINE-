"use client";

import {
  ArrowRight,
  MessageSquare,
  Languages,
  Package,
  PlugZap,
  ShieldCheck,
  AlertCircle,
  Bot,
  Users,
  KeyRound,
} from "lucide-react";
import { playClick } from "@/lib/ui-sound";
import type { NavTab } from "@/components/DynamicIslandHeader";
import type {
  ChannelConnection,
  Conversation,
  Product,
  Tenant,
  UserAccount,
  UserRole,
} from "@/lib/types";

interface DashboardOverviewProps {
  currentUser: UserAccount;
  tenant: Tenant;
  conversations: Conversation[];
  products: Product[];
  channels: ChannelConnection[];
  onNavigate: (tab: NavTab) => void;
}

const QUICK_FEATURES: {
  id: NavTab;
  title: string;
  desc: string;
  icon: typeof MessageSquare;
  accent: "dark" | "teal";
  roles: UserRole[];
}[] = [
  {
    id: "inbox",
    title: "Inbox WA & LINE.",
    desc: "Pantau chat otomatis real-time tiap 3 detik, audit skor RAG, dan ambil alih manual kapan saja.",
    icon: MessageSquare,
    accent: "dark",
    roles: ["super_admin", "tenant_admin", "cs_agent"],
  },
  {
    id: "prompt",
    title: "Prompt & Training Bahasa.",
    desc: "Latih gaya bahasa CS asli (Indonesia, Jawa, Mandarin Taiwan, Campuran) agar jawaban tidak kaku.",
    icon: Languages,
    accent: "teal",
    roles: ["super_admin", "tenant_admin"],
  },
  {
    id: "products",
    title: "Katalog Produk & Stok.",
    desc: "Cek daftar SKU, harga NT$, dan status stok real-time yang menjadi acuan ketat mesin RAG.",
    icon: Package,
    accent: "teal",
    roles: ["super_admin", "tenant_admin", "cs_agent"],
  },
  {
    id: "channels",
    title: "Kanal WA & LINE.",
    desc: "Lihat status koneksi instance WhatsApp Bridge, LINE Official Account (@368bccwk), dan webhook.",
    icon: PlugZap,
    accent: "dark",
    roles: ["super_admin", "tenant_admin"],
  },
  {
    id: "accounts",
    title: "Akun, Role & ACC Password.",
    desc: "Kelola akses Super Admin, Admin Toko, Agen CS, dan setujui permintaan ubah password.",
    icon: Users,
    accent: "dark",
    roles: ["super_admin", "tenant_admin"],
  },
  {
    id: "env",
    title: "Env, API Key & SMTP.",
    desc: "Kelola kunci Gemini, LINE, webhook secret, dan App Password Gmail alert CS secara aman.",
    icon: KeyRound,
    accent: "teal",
    roles: ["super_admin"],
  },
];

export function DashboardOverview({
  currentUser,
  tenant,
  conversations,
  products,
  channels,
  onNavigate,
}: DashboardOverviewProps) {
  const needsAdminCount = conversations.filter(
    (c) => c.mode === "NEEDS_ADMIN"
  ).length;
  const botActiveCount = conversations.filter(
    (c) => c.mode === "BOT_ACTIVE"
  ).length;
  const readyProducts = products.filter((p) => p.stock > 0 && p.isActive).length;
  const connectedChannels = channels.filter((c) => c.status === "connected").length;
  const visibleFeatures = QUICK_FEATURES.filter((f) =>
    f.roles.includes(currentUser.role)
  );

  const go = (tab: NavTab) => {
    playClick();
    onNavigate(tab);
  };

  return (
    <div className="h-full overflow-y-auto px-4 pb-10 pt-2 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Hero Greeting Card */}
        <section className="liquid-glass relative overflow-hidden rounded-3xl p-6 sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full bg-[#0f766e]/12 blur-3xl"
          />
          <div className="relative z-10 max-w-2xl space-y-4">
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Selamat datang, {currentUser.name}.
            </h1>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Kelola chat WhatsApp &amp; LINE otomatis berbasis RAG, stok real-time{" "}
              <strong className="font-medium text-[var(--text-primary)]">
                {tenant.name}
              </strong>
              , dan seluruh konfigurasi sistem dari satu layar.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => go("inbox")}
                className="group liquid-btn-dark inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-white"
              >
                <MessageSquare className="h-4 w-4" strokeWidth={1.8} />
                Buka Inbox WA
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  strokeWidth={2}
                />
              </button>
              <button
                type="button"
                onClick={() => go("prompt")}
                className="liquid-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-[var(--accent)]"
              >
                <Languages className="h-4 w-4" strokeWidth={1.8} />
                Training Gaya Bahasa
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/85 bg-white/70 px-3 py-1 text-xs font-medium text-[var(--text-primary)]">
                <AlertCircle
                  className="h-3.5 w-3.5 text-amber-600"
                  strokeWidth={2}
                />
                {needsAdminCount} chat perlu admin
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/85 bg-white/70 px-3 py-1 text-xs font-medium text-[var(--text-primary)]">
                <Bot className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={2} />
                {botActiveCount} bot aktif
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/85 bg-white/70 px-3 py-1 text-xs font-medium text-[var(--text-primary)]">
                <ShieldCheck
                  className="h-3.5 w-3.5 text-[var(--accent)]"
                  strokeWidth={2}
                />
                {connectedChannels} kanal terhubung · Gemini Flash Lite
              </span>
            </div>
          </div>
        </section>

        {/* 3 Live KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="liquid-glass rounded-2xl p-5">
            <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
              <MessageSquare className="h-3.5 w-3.5 text-[var(--accent)]" />
              Percakapan WA Aktif
            </p>
            <p className="mt-2 text-3xl font-bold tabular-nums text-[var(--text-primary)]">
              {conversations.length}
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {botActiveCount} bot · {needsAdminCount} perlu admin
            </p>
          </div>

          <div className="liquid-glass rounded-2xl p-5">
            <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
              <Package className="h-3.5 w-3.5 text-[var(--accent)]" />
              Produk Siap Stok
            </p>
            <p className="mt-2 text-3xl font-bold tabular-nums text-[var(--text-primary)]">
              {readyProducts} / {products.length}
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Stok 0 otomatis dialihkan ke admin
            </p>
          </div>

          <div className="liquid-glass rounded-2xl p-5">
            <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
              <PlugZap className="h-3.5 w-3.5 text-[var(--accent)]" />
              Kanal Terhubung
            </p>
            <p className="mt-2 text-3xl font-bold tabular-nums text-[var(--text-primary)]">
              {connectedChannels} / {channels.length}
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              WhatsApp Bridge &amp; LINE OA
            </p>
          </div>
        </section>

        {/* ALL Features in Quick Actions */}
        <section className="space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Aksi Cepat &amp; Seluruh Fitur
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleFeatures.map(({ id, title, desc, icon: Icon, accent }) => (
              <button
                key={id}
                type="button"
                onClick={() => go(id)}
                className="group liquid-card flex flex-col items-start rounded-3xl p-5 text-left"
              >
                <div
                  className={`mb-3.5 flex h-10 w-10 items-center justify-center rounded-2xl ${
                    accent === "dark"
                      ? "bg-[#1a2224] text-white"
                      : "bg-[var(--accent-soft)] text-[var(--accent)]"
                  }`}
                >
                  <Icon className="h-5 w-5" strokeWidth={1.75} />
                </div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  {title}
                </h2>
                <p className="mt-1 flex-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {desc}
                </p>
                <span
                  className={`mt-4 inline-flex items-center gap-1 text-xs font-semibold ${
                    accent === "dark"
                      ? "text-[var(--text-primary)]"
                      : "text-[var(--accent)]"
                  }`}
                >
                  Buka
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                    strokeWidth={2}
                  />
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
