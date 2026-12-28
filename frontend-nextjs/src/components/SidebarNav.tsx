"use client";

import {
  MessageSquare,
  Package,
  SlidersHorizontal,
  PlugZap,
  Building2,
  Users,
  Shield,
} from "lucide-react";
import type { Tenant, UserRole } from "@/lib/types";

export type NavTab = "inbox" | "products" | "prompt" | "channels" | "accounts";

interface SidebarNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  tenants: Tenant[];
  activeTenantId: number;
  onSelectTenant: (tenantId: number) => void;
  currentRole: UserRole;
  onSelectRole: (role: UserRole) => void;
  needsAdminCount: number;
}

const NAV_ITEMS: {
  id: NavTab;
  label: string;
  icon: typeof MessageSquare;
  roles: UserRole[];
}[] = [
  {
    id: "inbox",
    label: "Inbox",
    icon: MessageSquare,
    roles: ["super_admin", "tenant_admin", "cs_agent"],
  },
  {
    id: "products",
    label: "Produk",
    icon: Package,
    roles: ["super_admin", "tenant_admin", "cs_agent"],
  },
  {
    id: "prompt",
    label: "Prompt RAG",
    icon: SlidersHorizontal,
    roles: ["super_admin", "tenant_admin"],
  },
  {
    id: "channels",
    label: "Kanal",
    icon: PlugZap,
    roles: ["super_admin", "tenant_admin"],
  },
  {
    id: "accounts",
    label: "Akun & Role",
    icon: Users,
    roles: ["super_admin", "tenant_admin"],
  },
];

export function SidebarNav({
  activeTab,
  onSelectTab,
  tenants,
  activeTenantId,
  onSelectTenant,
  currentRole,
  onSelectRole,
  needsAdminCount,
}: SidebarNavProps) {
  const allowedItems = NAV_ITEMS.filter((item) =>
    item.roles.includes(currentRole)
  );

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
      {/* Brand header — exactly one brand mark in viewport */}
      <div className="flex h-14 items-center gap-2.5 border-b border-[var(--border-hairline)] px-4">
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--accent)] text-xs font-semibold text-white">
          SC
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold leading-tight text-[var(--text-primary)]">
            SmartCS RAG
          </p>
          <p className="truncate text-[11px] leading-tight text-[var(--text-muted)]">
            WA &amp; LINE Console
          </p>
        </div>
      </div>

      {/* Multi-tenant SaaS selector */}
      <div className="space-y-2.5 border-b border-[var(--border-hairline)] p-3">
        <div>
          <label
            htmlFor="tenant-select"
            className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]"
          >
            <Building2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            Ruang Toko (Tenant)
          </label>
          <select
            id="tenant-select"
            disabled={currentRole !== "super_admin"}
            value={activeTenantId}
            onChange={(e) => onSelectTenant(Number(e.target.value))}
            className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] outline-none transition disabled:opacity-60 focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
          >
            {tenants.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="role-preview"
            className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]"
          >
            <Shield className="h-3.5 w-3.5" strokeWidth={1.75} />
            Simulasi Role
          </label>
          <select
            id="role-preview"
            value={currentRole}
            onChange={(e) => onSelectRole(e.target.value as UserRole)}
            className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
          >
            <option value="super_admin">Super Admin (Platform)</option>
            <option value="tenant_admin">Admin Toko (Tenant)</option>
            <option value="cs_agent">Agen CS (Operator)</option>
          </select>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-0.5 p-2" aria-label="Menu utama">
        {allowedItems.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                isActive
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] ring-1 ring-[var(--border-hairline)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon
                  className={`h-4 w-4 ${
                    isActive
                      ? "text-[var(--accent)]"
                      : "text-[var(--text-muted)]"
                  }`}
                  strokeWidth={1.75}
                />
                {label}
              </span>
              {id === "inbox" && needsAdminCount > 0 && (
                <span className="tabular-nums rounded bg-[var(--warn-bg)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--warn-ink)]">
                  {needsAdminCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Honest demo/local indicator */}
      <div className="border-t border-[var(--border-hairline)] p-3 text-[11px] leading-relaxed text-[var(--text-muted)]">
        <p className="font-medium text-[var(--text-secondary)]">
          Mode Pratinjau Lokal
        </p>
        <p>Menampilkan data contoh hingga API mitra &amp; VPS terhubung.</p>
      </div>
    </aside>
  );
}
