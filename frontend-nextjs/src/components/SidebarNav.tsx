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
import { CustomSelect } from "@/components/CustomSelect";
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
      <div className="liquid-glass flex h-14 items-center gap-2.5 border-b border-[var(--border-hairline)] px-4">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#171717] text-xs font-semibold text-white shadow-sm">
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
          <CustomSelect
            id="tenant-select"
            disabled={currentRole !== "super_admin"}
            value={String(activeTenantId)}
            onChange={(val) => onSelectTenant(Number(val))}
            options={tenants.map((t) => ({
              value: String(t.id),
              label: t.name,
              hint: t.slug,
            }))}
          />
        </div>

        <div>
          <label
            htmlFor="role-preview"
            className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]"
          >
            <Shield className="h-3.5 w-3.5" strokeWidth={1.75} />
            Simulasi Role
          </label>
          <CustomSelect
            id="role-preview"
            value={currentRole}
            onChange={(val) => onSelectRole(val as UserRole)}
            options={[
              {
                value: "super_admin",
                label: "Super Admin (Platform)",
                hint: "Semua tenant & akun",
              },
              {
                value: "tenant_admin",
                label: "Admin Toko (Tenant)",
                hint: "Kelola 1 ruang toko",
              },
              {
                value: "cs_agent",
                label: "Agen CS (Operator)",
                hint: "Inbox & katalog read-only",
              },
            ]}
          />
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

      {/* Local SQLite persistence indicator */}
      <div className="border-t border-[var(--border-hairline)] p-3 text-[11px] leading-relaxed text-[var(--text-muted)]">
        <p className="font-medium text-[var(--accent)]">
          SQLite Lokal Aktif
        </p>
        <p>Perubahan tersimpan di data/smartcs_local.sqlite.</p>
      </div>
    </aside>
  );
}
