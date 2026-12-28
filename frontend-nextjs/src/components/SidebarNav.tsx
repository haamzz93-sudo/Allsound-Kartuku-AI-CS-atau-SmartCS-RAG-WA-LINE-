"use client";

import {
  MessageSquare,
  Package,
  SlidersHorizontal,
  PlugZap,
  Building2,
  Users,
  LogOut,
} from "lucide-react";
import { CustomSelect } from "@/components/CustomSelect";
import type { Tenant, UserAccount, UserRole } from "@/lib/types";

export type NavTab = "inbox" | "products" | "prompt" | "channels" | "accounts";

interface SidebarNavProps {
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
  currentUser,
  onLogout,
  needsAdminCount,
}: SidebarNavProps) {
  const allowedItems = NAV_ITEMS.filter((item) =>
    item.roles.includes(currentUser.role)
  );
  const activeTenant = tenants.find((t) => t.id === activeTenantId);

  return (
    <aside className="liquid-panel flex w-64 shrink-0 flex-col border-r">
      {/* Brand header */}
      <div className="flex h-14 items-center gap-2.5 border-b border-[var(--border-soft)] px-4">
        <div className="liquid-btn-dark flex h-8 w-8 items-center justify-center rounded-xl text-xs font-semibold text-white">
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

      {/* Tenant section — editable strictly for Super Admin */}
      <div className="border-b border-[var(--border-soft)] p-3">
        <label
          htmlFor="tenant-select"
          className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]"
        >
          <Building2 className="h-3.5 w-3.5" strokeWidth={1.75} />
          Ruang Toko (Tenant)
        </label>
        {currentUser.role === "super_admin" ? (
          <CustomSelect
            id="tenant-select"
            value={String(activeTenantId)}
            onChange={(val) => onSelectTenant(Number(val))}
            options={tenants.map((t) => ({
              value: String(t.id),
              label: t.name,
              hint: t.slug,
            }))}
          />
        ) : (
          <div className="rounded-lg border border-white/80 bg-white/50 px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)]">
            {activeTenant?.name ?? `Tenant #${activeTenantId}`}
          </div>
        )}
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
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                isActive
                  ? "liquid-glass text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:bg-white/45 hover:text-[var(--text-primary)]"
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

      {/* Logged-in account + Logout */}
      <div className="m-3 space-y-2.5 rounded-2xl border border-white/85 bg-white/55 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
              {currentUser.name}
            </p>
            <span className="shrink-0 rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent)]">
              {ROLE_LABEL[currentUser.role]}
            </span>
          </div>
          <p className="truncate text-[10px] text-[var(--text-muted)]">
            {currentUser.email}
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="liquid-btn inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
          Keluar
        </button>
      </div>
    </aside>
  );
}
