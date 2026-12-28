"use client";

import { useEffect, useState } from "react";
import { SidebarNav, type NavTab } from "@/components/SidebarNav";
import { InboxWorkspace } from "@/components/InboxWorkspace";
import { ProductCatalog } from "@/components/ProductCatalog";
import { PromptSettings } from "@/components/PromptSettings";
import { ChannelsPanel } from "@/components/ChannelsPanel";
import { AccountsPanel } from "@/components/AccountsPanel";
import type {
  BotDecision,
  ChannelConnection,
  Conversation,
  ConversationMode,
  Product,
  Tenant,
  UserAccount,
  UserRole,
} from "@/lib/types";

interface BootstrapResponse {
  tenants: Tenant[];
  users: UserAccount[];
  products: Product[];
  channels: ChannelConnection[];
  conversations: Conversation[];
  dbFile: string;
}

export default function HomePage() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>("inbox");
  const [currentRole, setCurrentRole] = useState<UserRole>("super_admin");
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [channels, setChannels] = useState<ChannelConnection[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeTenantId, setActiveTenantId] = useState<number>(1);
  const [selectedConvId, setSelectedConvId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/state", { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as BootstrapResponse;
        if (cancelled) return;
        setTenants(data.tenants);
        setUsers(data.users);
        setProducts(data.products);
        setChannels(data.channels);
        setConversations(data.conversations);
        const firstTenantId = data.tenants[0]?.id ?? 1;
        setActiveTenantId(firstTenantId);
        const firstConv = data.conversations.find(
          (c) => c.tenantId === firstTenantId
        );
        setSelectedConvId(firstConv?.id ?? null);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? `Gagal memuat SQLite lokal: ${err.message}`
              : "Gagal memuat SQLite lokal."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[var(--bg-canvas)] text-sm text-[var(--text-muted)]">
        Memuat database SQLite lokal...
      </div>
    );
  }

  if (loadError || tenants.length === 0) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[var(--bg-canvas)] p-6">
        <div className="max-w-md rounded-lg border border-[var(--danger-ink)]/20 bg-[var(--danger-bg)] p-4 text-sm text-[var(--danger-ink)]">
          {loadError ?? "Database SQLite belum memiliki data tenant."}
        </div>
      </div>
    );
  }

  const activeTenant =
    tenants.find((t) => t.id === activeTenantId) ?? tenants[0];
  const tenantConversations = conversations.filter(
    (c) => c.tenantId === activeTenantId
  );
  const tenantProducts = products.filter((p) => p.tenantId === activeTenantId);
  const tenantChannels = channels.filter(
    (ch) => ch.tenantId === activeTenantId
  );
  const needsAdminCount = tenantConversations.filter(
    (c) => c.mode === "NEEDS_ADMIN"
  ).length;

  const handleSelectRole = (role: UserRole) => {
    setCurrentRole(role);
    if (
      role === "cs_agent" &&
      (activeTab === "prompt" ||
        activeTab === "channels" ||
        activeTab === "accounts")
    ) {
      setActiveTab("inbox");
    }
  };

  const handleSelectTenant = (tenantId: number) => {
    setActiveTenantId(tenantId);
    const firstConv = conversations.find((c) => c.tenantId === tenantId);
    setSelectedConvId(firstConv?.id ?? null);
  };

  const handleChangeMode = async (convId: number, mode: ConversationMode) => {
    const decision: BotDecision =
      mode === "HUMAN_TAKEOVER" ? "SKIPPED_HUMAN_MODE" : "REPLIED";
    const reason =
      mode === "HUMAN_TAKEOVER"
        ? "Admin mengambil alih percakapan dari dashboard. Bot dijeda."
        : "Bot diaktifkan kembali oleh admin.";

    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? { ...c, mode, lastDecision: decision, decisionReason: reason }
          : c
      )
    );

    await fetch(`/api/conversations/${convId}/mode`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode, decision, reason }),
    });
  };

  const handleSendAdminMessage = async (convId: number, body: string) => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const timestamp = `${hh}:${mm}`;

    const res = await fetch(`/api/conversations/${convId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body, timestamp }),
    });
    if (!res.ok) return;
    const { data: savedMsg } = await res.json();

    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? {
              ...c,
              mode: "HUMAN_TAKEOVER",
              lastMessageAt: timestamp,
              lastDecision: "SKIPPED_HUMAN_MODE",
              decisionReason:
                "Admin membalas manual melalui dashboard. Bot dijeda otomatis.",
              messages: [...c.messages, savedMsg],
            }
          : c
      )
    );
  };

  const handleSaveTenant = async (updated: Tenant) => {
    setTenants((prev) =>
      prev.map((t) => (t.id === updated.id ? updated : t))
    );
    await fetch(`/api/tenants/${updated.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updated),
    });
  };

  const handleSaveUserPrompt = async (
    userId: number,
    customSystemPrompt: string
  ) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    const updated = { ...target, customSystemPrompt };
    setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
    await fetch(`/api/users/${userId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updated),
    });
  };

  const handleCreateUser = async (
    data: Omit<UserAccount, "id" | "lastLoginAt">
  ) => {
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) return;
    const { data: created } = (await res.json()) as { data: UserAccount };
    setUsers((prev) => [...prev, created]);
  };

  const handleUpdateUser = async (updated: UserAccount) => {
    const res = await fetch(`/api/users/${updated.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updated),
    });
    if (!res.ok) return;
    const { data: saved } = (await res.json()) as { data: UserAccount };
    setUsers((prev) => prev.map((u) => (u.id === saved.id ? saved : u)));
  };

  const handleDeleteUser = async (id: number) => {
    const res = await fetch(`/api/users/${id}`, { method: "DELETE" });
    if (!res.ok) return;
    setUsers((prev) => prev.filter((u) => u.id !== id));
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--bg-canvas)]">
      <SidebarNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        tenants={tenants}
        activeTenantId={activeTenantId}
        onSelectTenant={handleSelectTenant}
        currentRole={currentRole}
        onSelectRole={handleSelectRole}
        needsAdminCount={needsAdminCount}
      />
      <main
        key={activeTab}
        className="animate-panel-fade min-w-0 flex-1 overflow-hidden"
      >
        {activeTab === "inbox" && (
          <InboxWorkspace
            conversations={tenantConversations}
            selectedId={selectedConvId}
            onSelect={setSelectedConvId}
            onChangeMode={handleChangeMode}
            onSendAdminMessage={handleSendAdminMessage}
          />
        )}
        {activeTab === "products" && (
          <ProductCatalog products={tenantProducts} />
        )}
        {activeTab === "prompt" && (
          <PromptSettings
            tenant={activeTenant}
            users={users}
            onSaveTenant={handleSaveTenant}
            onSaveUserPrompt={handleSaveUserPrompt}
          />
        )}
        {activeTab === "channels" && (
          <ChannelsPanel channels={tenantChannels} />
        )}
        {activeTab === "accounts" && (
          <AccountsPanel
            users={users}
            tenants={tenants}
            currentRole={currentRole}
            activeTenantId={activeTenantId}
            onCreate={handleCreateUser}
            onUpdate={handleUpdateUser}
            onDelete={handleDeleteUser}
          />
        )}
      </main>
    </div>
  );
}
