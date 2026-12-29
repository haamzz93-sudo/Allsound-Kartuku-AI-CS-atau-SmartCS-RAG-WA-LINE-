"use client";

import { useEffect, useRef, useState } from "react";
import {
  LayoutGrid,
  MessageSquare,
  Package,
  SlidersHorizontal,
  PlugZap,
  Users,
  KeyRound,
  LogOut,
  Volume2,
  VolumeX,
  Bell,
  Menu,
  X,
  Building2,
} from "lucide-react";
import {
  isSoundMuted,
  playClick,
  playSuccess,
  setSoundMuted,
} from "@/lib/ui-sound";
import type { Tenant, UserAccount, UserRole } from "@/lib/types";

export type NavTab =
  | "overview"
  | "inbox"
  | "products"
  | "prompt"
  | "channels"
  | "accounts"
  | "env";

interface NotificationItem {
  id: number;
  conversationId: number;
  eventType: string;
  target: string;
  subject: string;
  status: string;
  createdAt: string;
}

interface DynamicIslandHeaderProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  tenants: Tenant[];
  activeTenantId: number;
  onSelectTenant: (tenantId: number) => void;
  currentUser: UserAccount;
  onLogout: () => void;
  needsAdminCount: number;
}

const ROLE_LABEL: Record<UserRole, string> = {
  super_admin: "Super Admin",
  tenant_admin: "Admin Toko",
  cs_agent: "Agen CS",
};

const NAV_ITEMS: {
  id: NavTab;
  label: string;
  shortLabel: string;
  icon: typeof MessageSquare;
  roles: UserRole[];
}[] = [
  {
    id: "overview",
    label: "Ringkasan",
    shortLabel: "Home",
    icon: LayoutGrid,
    roles: ["super_admin", "tenant_admin", "cs_agent"],
  },
  {
    id: "inbox",
    label: "Inbox WA",
    shortLabel: "Inbox",
    icon: MessageSquare,
    roles: ["super_admin", "tenant_admin", "cs_agent"],
  },
  {
    id: "products",
    label: "Produk",
    shortLabel: "Produk",
    icon: Package,
    roles: ["super_admin", "tenant_admin", "cs_agent"],
  },
  {
    id: "prompt",
    label: "Prompt & Training",
    shortLabel: "RAG",
    icon: SlidersHorizontal,
    roles: ["super_admin", "tenant_admin"],
  },
  {
    id: "channels",
    label: "Kanal",
    shortLabel: "Kanal",
    icon: PlugZap,
    roles: ["super_admin", "tenant_admin"],
  },
  {
    id: "accounts",
    label: "Akun & Role",
    shortLabel: "Akun",
    icon: Users,
    roles: ["super_admin", "tenant_admin"],
  },
  {
    id: "env",
    label: "Env & API",
    shortLabel: "Env",
    icon: KeyRound,
    roles: ["super_admin"],
  },
];

export function DynamicIslandHeader({
  activeTab,
  onSelectTab,
  tenants,
  activeTenantId,
  onSelectTenant,
  currentUser,
  onLogout,
  needsAdminCount,
}: DynamicIslandHeaderProps) {
  const [muted, setMuted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [welcomeToast, setWelcomeToast] = useState(false);
  const [testEmailBusy, setTestEmailBusy] = useState(false);
  const [testEmailStatus, setTestEmailStatus] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMuted(isSoundMuted());
    // Show welcome Dynamic Island pill once per mount
    setWelcomeToast(true);
    playSuccess();
    const timer = window.setTimeout(() => setWelcomeToast(false), 4200);
    return () => window.clearTimeout(timer);
  }, []);

  const handleTestEmail = async () => {
    if (testEmailBusy) return;
    playClick();
    setTestEmailBusy(true);
    setTestEmailStatus(null);
    try {
      const res = await fetch("/api/notifications/test", { method: "POST" });
      const data = (await res.json()) as {
        emailSent?: boolean;
        status?: string;
        targetEmail?: string;
      };
      if (data.emailSent) {
        setTestEmailStatus(`Email terkirim ke ${data.targetEmail}`);
      } else if (data.status === "queued_no_smtp") {
        setTestEmailStatus(
          "Tercatat di DB — isi SMTP_PASS (App Password Gmail) di Env & API agar terkirim."
        );
      } else {
        setTestEmailStatus(`Gagal mengirim (${data.status ?? "error"}).`);
      }
      // Reload logs
      const lr = await fetch("/api/notifications", { cache: "no-store" });
      if (lr.ok) {
        const lj = (await lr.json()) as { data?: NotificationItem[] };
        setNotifications(lj.data ?? []);
      }
    } catch {
      setTestEmailStatus("Gagal terhubung ke server.");
    } finally {
      setTestEmailBusy(false);
    }
  };

  // Load notifications when bell opens
  useEffect(() => {
    if (!bellOpen) return;
    fetch("/api/notifications", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { data: [] }))
      .then((json: { data?: NotificationItem[] }) => {
        setNotifications(json.data ?? []);
      })
      .catch(() => {});
  }, [bellOpen]);

  // Close popovers on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setBellOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const allowedItems = NAV_ITEMS.filter((item) =>
    item.roles.includes(currentUser.role)
  );
  const activeTenant = tenants.find((t) => t.id === activeTenantId);

  const handleTabClick = (tab: NavTab) => {
    playClick();
    onSelectTab(tab);
    setMenuOpen(false);
  };

  const handleToggleSound = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
    if (!next) {
      setTimeout(() => playClick(), 20);
    }
  };

  const compactMode = activeTab === "inbox" && !welcomeToast && !menuOpen;

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 pb-2 sm:px-5">
      <div className="mx-auto flex max-w-6xl items-center justify-center gap-2.5">
        {/* Main Dark Frosted Dynamic Island (expands on toast / shrinks in inbox) */}
        <div
          className={`relative flex w-full items-center justify-between gap-2 rounded-full border border-white/20 bg-[#1a2224]/90 text-white shadow-[0_18px_42px_-12px_rgba(15,23,22,0.52),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            compactMode
              ? "max-w-3xl px-2.5 py-1.5 sm:px-3"
              : "max-w-5xl px-2.5 py-2 sm:px-3.5"
          }`}
        >
          {/* Left: Brand Logo */}
          <button
            type="button"
            onClick={() => handleTabClick("overview")}
            className="flex shrink-0 items-center gap-2.5 rounded-full pr-2 text-left transition hover:opacity-90"
          >
            <img
              src="/images/smartcs-logo.jpg"
              alt="Logo SmartCS RAG"
              className="h-8 w-8 rounded-full border border-white/25 object-cover shadow-sm"
            />
            <div className="hidden leading-tight sm:block">
              <p className="text-xs font-semibold tracking-tight text-white">
                SmartCS RAG
              </p>
              <p className="text-[10px] text-white/60">
                {activeTenant?.name ?? "Allsound & Kartuku"}
              </p>
            </div>
          </button>

          {/* Center: Welcome toast pill OR Desktop Navigation Pills */}
          {welcomeToast ? (
            <div className="animate-msg-in flex items-center gap-2 rounded-full bg-emerald-500/20 px-3.5 py-1 text-xs font-medium text-emerald-200 border border-emerald-400/30">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="truncate max-w-[200px] sm:max-w-none">
                Selamat datang, {currentUser.name}!
              </span>
            </div>
          ) : (
          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-1 lg:flex"
          >
            {allowedItems.map(({ id, shortLabel, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleTabClick(id)}
                  className={`relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition ${
                    active
                      ? "bg-[#0f766e] text-white shadow-[0_4px_14px_-2px_rgba(15,118,110,0.7)]"
                      : "text-white/75 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
                  <span>{shortLabel}</span>
                  {id === "inbox" && needsAdminCount > 0 && (
                    <span className="ml-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-400 px-1 text-[9px] font-bold text-slate-900">
                      {needsAdminCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
          )}

          {/* Right: User pill, Logout, Sound Toggle, Menu */}
          <div className="flex shrink-0 items-center gap-1.5">
            <div className="hidden items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90 md:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span className="max-w-[110px] truncate">{currentUser.name}</span>
            </div>

            <button
              type="button"
              onClick={() => {
                playClick();
                onLogout();
              }}
              title="Keluar"
              aria-label="Keluar"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-emerald-200 transition hover:bg-rose-500/25 hover:text-rose-200"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.8} />
            </button>

            <button
              type="button"
              onClick={handleToggleSound}
              title={muted ? "Aktifkan suara klik" : "Matikan suara klik"}
              aria-label={muted ? "Aktifkan suara" : "Matikan suara"}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/85 transition hover:bg-white/20"
            >
              {muted ? (
                <VolumeX className="h-3.5 w-3.5" strokeWidth={1.8} />
              ) : (
                <Volume2 className="h-3.5 w-3.5" strokeWidth={1.8} />
              )}
            </button>

            {/* Drawer Menu Button (for mobile, split-screen, and tenant switcher) */}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setMenuOpen((v) => !v);
                }}
                aria-label="Buka menu"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/15 text-white transition hover:bg-white/25"
              >
                {menuOpen ? (
                  <X className="h-4 w-4" strokeWidth={1.8} />
                ) : (
                  <Menu className="h-4 w-4" strokeWidth={1.8} />
                )}
              </button>

              {menuOpen && (
                <div className="animate-dropdown-in absolute right-0 top-11 z-50 w-64 rounded-2xl border border-white/75 bg-white/92 p-2.5 text-[var(--text-primary)] shadow-[0_24px_60px_-15px_rgba(15,23,22,0.35)] backdrop-blur-2xl">
                  <div className="mb-2 border-b border-[var(--border-soft)] px-2 pb-2">
                    <p className="text-xs font-semibold">{currentUser.name}</p>
                    <p className="text-[10px] text-[var(--text-muted)]">
                      {ROLE_LABEL[currentUser.role]} · {currentUser.email}
                    </p>
                  </div>

                  {currentUser.role === "super_admin" && (
                    <div className="mb-2 border-b border-[var(--border-soft)] px-2 pb-2.5">
                      <p className="mb-1 flex items-center gap-1 text-[10px] font-medium text-[var(--text-muted)]">
                        <Building2 className="h-3 w-3" strokeWidth={1.75} />
                        Pilih Ruang Toko (Tenant)
                      </p>
                      <div className="space-y-1">
                        {tenants.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              playClick();
                              onSelectTenant(t.id);
                              setMenuOpen(false);
                            }}
                            className={`w-full rounded-lg px-2 py-1 text-left text-[11px] font-medium transition ${
                              t.id === activeTenantId
                                ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                                : "hover:bg-slate-100 text-[var(--text-secondary)]"
                            }`}
                          >
                            {t.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-0.5">
                    {allowedItems.map(({ id, label, icon: Icon }) => {
                      const active = activeTab === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => handleTabClick(id)}
                          className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium transition ${
                            active
                              ? "bg-[#0f766e] text-white"
                              : "text-[var(--text-primary)] hover:bg-slate-100/80"
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                            {label}
                          </span>
                          {id === "inbox" && needsAdminCount > 0 && (
                            <span
                              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                                active
                                  ? "bg-white/25 text-white"
                                  : "bg-[var(--warn-bg)] text-[var(--warn-ink)]"
                              }`}
                            >
                              {needsAdminCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Floating Notification Bell Bubble (outside island, like NUSA Sehati) */}
        <div className="relative shrink-0" ref={bellRef}>
          <button
            type="button"
            onClick={() => {
              playClick();
              setBellOpen((v) => !v);
            }}
            aria-label="Notifikasi CS"
            className="liquid-glass relative flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-primary)] shadow-[0_12px_28px_-8px_rgba(15,23,22,0.28)] transition hover:scale-105"
          >
            <Bell className="h-4.5 w-4.5" strokeWidth={1.8} />
            {needsAdminCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#0f766e] px-1 text-[10px] font-bold text-white shadow">
                {needsAdminCount}
              </span>
            )}
          </button>

          {bellOpen && (
            <div className="animate-dropdown-in absolute right-0 top-14 z-50 w-72 rounded-2xl border border-white/80 bg-white/95 p-3 shadow-[0_24px_60px_-15px_rgba(15,23,22,0.3)] backdrop-blur-2xl sm:w-80">
              <div className="mb-2 flex items-center justify-between border-b border-[var(--border-soft)] pb-2">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  Notifikasi &amp; Escalation CS
                </p>
                <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent)]">
                  {notifications.length} log
                </span>
              </div>
              <div className="max-h-64 space-y-2 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[var(--text-muted)]">
                    Belum ada chat yang perlu admin.
                  </p>
                ) : (
                  notifications.slice(0, 8).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        playClick();
                        onSelectTab("inbox");
                        setBellOpen(false);
                      }}
                      className="block w-full rounded-xl border border-slate-100 bg-slate-50/80 p-2.5 text-left transition hover:bg-[var(--accent-soft)]/50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[11px] font-semibold text-[var(--text-primary)]">
                          {n.eventType}
                        </span>
                        <span className="shrink-0 text-[10px] text-[var(--text-muted)]">
                          {n.createdAt}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
                        {n.subject}
                      </p>
                    </button>
                  ))
                )}
              </div>
              {currentUser.role !== "cs_agent" && (
                <div className="mt-2.5 border-t border-[var(--border-soft)] pt-2.5 space-y-1.5">
                  <button
                    type="button"
                    disabled={testEmailBusy}
                    onClick={handleTestEmail}
                    className="liquid-btn-primary w-full rounded-xl py-1.5 text-[11px] font-medium disabled:opacity-60"
                  >
                    {testEmailBusy ? "Mengirim tes..." : "Kirim Tes Email Alert CS"}
                  </button>
                  {testEmailStatus && (
                    <p className="text-[10px] leading-snug text-[var(--text-secondary)]">
                      {testEmailStatus}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
