"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DynamicIslandHeader,
  type NavTab,
} from "@/components/DynamicIslandHeader";
import { DashboardOverview } from "@/components/DashboardOverview";
import { InboxWorkspace } from "@/components/InboxWorkspace";
import { ProductCatalog } from "@/components/ProductCatalog";
import { PromptSettings } from "@/components/PromptSettings";
import { ChannelsPanel } from "@/components/ChannelsPanel";
import { AccountsPanel } from "@/components/AccountsPanel";
import { EnvConfigPanel } from "@/components/EnvConfigPanel";
import { playNotify } from "@/lib/ui-sound";
import type {
  BotDecision,
  ChannelConnection,
  Conversation,
  ConversationMode,
  Product,
  Tenant,
  UserAccount,
} from "@/lib/types";

interface BootstrapResponse {
  tenants: Tenant[];
  users: UserAccount[];
  products: Product[];
  channels: ChannelConnection[];
  conversations: Conversation[];
  dbFile: string;
}

const ALL_TABS: NavTab[] = [
  "overview",
  "inbox",
  "products",
  "prompt",
  "channels",
  "accounts",
  "env",
];

function getAllowedTabs(role: UserAccount["role"]): NavTab[] {
  if (role === "super_admin") return ALL_TABS;
  if (role === "tenant_admin") return ALL_TABS.filter((t) => t !== "env");
  return ["overview", "inbox", "products"];
}

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>("overview");
  const prevNeedsAdminRef = useRef<number | null>(null);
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
        const meRes = await fetch("/api/auth/me", { cache: "no-store" });
        if (meRes.status === 401) {
          router.replace("/login");
          return;
        }
        if (!meRes.ok) throw new Error(`Auth HTTP ${meRes.status}`);
        const meData = (await meRes.json()) as { user: UserAccount };

        const stateRes = await fetch("/api/state", { cache: "no-store" });
        if (!stateRes.ok) throw new Error(`State HTTP ${stateRes.status}`);
        const data = (await stateRes.json()) as BootstrapResponse;

        if (cancelled) return;
        setCurrentUser(meData.user);
        setTenants(data.tenants);
        setUsers(data.users);
        setProducts(data.products);
        setChannels(data.channels);
        setConversations(data.conversations);

        // Tenant locking: non-super_admin strictly locked to their own tenant_id
        const initialTenantId =
          meData.user.role === "super_admin"
            ? (data.tenants[0]?.id ?? 1)
            : (meData.user.tenantId ?? data.tenants[0]?.id ?? 1);
        setActiveTenantId(initialTenantId);

        // Restore active tab from URL ?tab=... or localStorage so refresh stays on the same page
        const allowedTabs = getAllowedTabs(meData.user.role);
        const urlTab = new URLSearchParams(window.location.search).get("tab") as NavTab | null;
        const storedTab = window.localStorage.getItem("smartcs_active_tab") as NavTab | null;
        const candidateTab = urlTab || storedTab;
        const nextTab: NavTab =
          candidateTab && allowedTabs.includes(candidateTab)
            ? candidateTab
            : "overview";
        setActiveTab(nextTab);
        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.set("tab", nextTab);
        window.history.replaceState(null, "", nextUrl.toString());

        // Restore last selected conversation if still present for this tenant
        const savedConvRaw = window.localStorage.getItem("smartcs_selected_conv");
        const savedConvId = savedConvRaw ? Number(savedConvRaw) : null;
        const tenantConvs = data.conversations.filter(
          (c) => c.tenantId === initialTenantId
        );
        const restoredConv =
          savedConvId !== null
            ? tenantConvs.find((c) => c.id === savedConvId)
            : undefined;
        setSelectedConvId(restoredConv?.id ?? tenantConvs[0]?.id ?? null);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? `Gagal memuat dashboard: ${err.message}`
              : "Gagal memuat dashboard."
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
  }, [router]);

  // Auto-refresh percakapan realtime setiap 3 detik saat tab aktif
  useEffect(() => {
    if (loading || !currentUser || loadError) return;
    let inFlight = false;
    let disposed = false;

    const syncConversations = async () => {
      if (inFlight || disposed || document.visibilityState !== "visible") return;
      inFlight = true;
      try {
        const res = await fetch("/api/state", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as BootstrapResponse;
        if (disposed) return;
        setConversations(data.conversations);
        const currentNeedsAdmin = data.conversations.filter(
          (c) => c.mode === "NEEDS_ADMIN"
        ).length;
        if (
          prevNeedsAdminRef.current !== null &&
          currentNeedsAdmin > prevNeedsAdminRef.current
        ) {
          playNotify();
        }
        prevNeedsAdminRef.current = currentNeedsAdmin;
        setSelectedConvId((prev) => {
          if (prev !== null && data.conversations.some((c) => c.id === prev)) {
            return prev;
          }
          return prev;
        });
      } catch {
        // Diam-diam abaikan error jaringan sementara
      } finally {
        inFlight = false;
      }
    };

    const timer = window.setInterval(syncConversations, 3000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") syncConversations();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      disposed = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [loading, currentUser, loadError]);

  const handleSelectTab = (tab: NavTab) => {
    setActiveTab(tab);
    window.localStorage.setItem("smartcs_active_tab", tab);
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set("tab", tab);
    window.history.replaceState(null, "", nextUrl.toString());
  };

  const handleSelectConv = (id: number) => {
    setSelectedConvId(id);
    window.localStorage.setItem("smartcs_selected_conv", String(id));
  };

  const handleLogout = async () => {
    window.localStorage.removeItem("smartcs_active_tab");
    window.localStorage.removeItem("smartcs_selected_conv");
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  if (loading || !currentUser) {
    return (
      <div className="glass-stage flex h-screen w-screen items-center justify-center text-sm text-[var(--text-muted)]">
        Memeriksa sesi login...
      </div>
    );
  }

  if (loadError || tenants.length === 0) {
    return (
      <div className="glass-stage flex h-screen w-screen items-center justify-center p-6">
        <div className="max-w-md rounded-xl border border-[var(--danger-ink)]/20 bg-[var(--danger-bg)] p-4 text-sm text-[var(--danger-ink)]">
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

  const handleSelectTenant = (tenantId: number) => {
    if (currentUser.role !== "super_admin") return;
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

  const handleSimulateCustomerMessage = async (
    convId: number,
    body: string
  ) => {
    const res = await fetch("/api/rag/simulate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: convId, message: body }),
    });
    if (!res.ok) return;
    const data = await res.json();

    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== convId) return c;
        const nextMessages = [...c.messages, data.inboundMsg];
        if (data.botMsg) nextMessages.push(data.botMsg);
        return {
          ...c,
          mode: data.mode,
          lastMessageAt: data.botMsg?.createdAt ?? data.inboundMsg.createdAt,
          lastDecision: data.rag.decision,
          matchedSku: data.rag.matchedSku,
          similarityScore: data.rag.similarityScore,
          decisionReason: data.rag.reason,
          messages: nextMessages,
        };
      })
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
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#f4f7f7]">
      {/* Subtle Nano Banana Glass Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-cover bg-center opacity-55"
        style={{ backgroundImage: "url('/images/glass-backdrop.jpg')" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-gradient-to-b from-white/55 via-white/35 to-[#eaf0ef]/80"
      />

      <DynamicIslandHeader
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        tenants={tenants}
        activeTenantId={activeTenantId}
        onSelectTenant={handleSelectTenant}
        currentUser={currentUser}
        onLogout={handleLogout}
        needsAdminCount={needsAdminCount}
      />

      <main
        key={activeTab}
        className="animate-panel-fade relative z-10 min-h-0 min-w-0 flex-1 overflow-hidden"
      >
        {activeTab === "overview" && (
          <DashboardOverview
            currentUser={currentUser}
            tenant={activeTenant}
            conversations={tenantConversations}
            products={tenantProducts}
            channels={tenantChannels}
            onNavigate={handleSelectTab}
          />
        )}
        {activeTab === "inbox" && (
          <div className="mx-auto flex h-full max-w-[1400px] px-0 pb-0 sm:px-4 sm:pb-4">
            <div className="liquid-glass flex min-h-0 w-full flex-1 overflow-hidden sm:rounded-3xl">
              <InboxWorkspace
                conversations={tenantConversations}
                selectedId={selectedConvId}
                onSelect={handleSelectConv}
                onChangeMode={handleChangeMode}
                onSendAdminMessage={handleSendAdminMessage}
                onSimulateCustomerMessage={handleSimulateCustomerMessage}
              />
            </div>
          </div>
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
            currentRole={currentUser.role}
            activeTenantId={activeTenantId}
            onCreate={handleCreateUser}
            onUpdate={handleUpdateUser}
            onDelete={handleDeleteUser}
          />
        )}
        {activeTab === "env" && currentUser.role === "super_admin" && (
          <EnvConfigPanel />
        )}
      </main>
    </div>
  );
}
