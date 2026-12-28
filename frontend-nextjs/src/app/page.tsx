"use client";

import { useState } from "react";
import { SidebarNav, type NavTab } from "@/components/SidebarNav";
import { InboxWorkspace } from "@/components/InboxWorkspace";
import { ProductCatalog } from "@/components/ProductCatalog";
import { PromptSettings } from "@/components/PromptSettings";
import { ChannelsPanel } from "@/components/ChannelsPanel";
import { AccountsPanel } from "@/components/AccountsPanel";
import {
  SAMPLE_CHANNELS,
  SAMPLE_CONVERSATIONS,
  SAMPLE_PRODUCTS,
  SAMPLE_TENANTS,
  SAMPLE_USERS,
} from "@/lib/sample-data";
import type {
  Conversation,
  ConversationMode,
  Tenant,
  UserAccount,
  UserRole,
} from "@/lib/types";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<NavTab>("inbox");
  const [currentRole, setCurrentRole] = useState<UserRole>("super_admin");
  const [tenants, setTenants] = useState<Tenant[]>(SAMPLE_TENANTS);
  const [users, setUsers] = useState<UserAccount[]>(SAMPLE_USERS);
  const [activeTenantId, setActiveTenantId] = useState<number>(
    SAMPLE_TENANTS[0].id
  );
  const [conversations, setConversations] =
    useState<Conversation[]>(SAMPLE_CONVERSATIONS);
  const [selectedConvId, setSelectedConvId] = useState<number | null>(
    SAMPLE_CONVERSATIONS[0].id
  );

  const activeTenant =
    tenants.find((t) => t.id === activeTenantId) ?? tenants[0];
  const tenantConversations = conversations.filter(
    (c) => c.tenantId === activeTenantId
  );
  const tenantProducts = SAMPLE_PRODUCTS.filter(
    (p) => p.tenantId === activeTenantId
  );
  const tenantChannels = SAMPLE_CHANNELS.filter(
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

  const handleChangeMode = (convId: number, mode: ConversationMode) => {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? {
              ...c,
              mode,
              lastDecision:
                mode === "HUMAN_TAKEOVER"
                  ? "SKIPPED_HUMAN_MODE"
                  : c.lastDecision,
              decisionReason:
                mode === "HUMAN_TAKEOVER"
                  ? "Admin mengambil alih percakapan dari dashboard. Bot dijeda."
                  : "Bot diaktifkan kembali oleh admin.",
            }
          : c
      )
    );
  };

  const handleSendAdminMessage = (convId: number, body: string) => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? {
              ...c,
              mode: "HUMAN_TAKEOVER",
              lastMessageAt: `${hh}:${mm}`,
              lastDecision: "SKIPPED_HUMAN_MODE",
              decisionReason:
                "Admin membalas manual melalui dashboard. Bot dijeda otomatis.",
              messages: [
                ...c.messages,
                {
                  id: Date.now(),
                  direction: "outbound_admin",
                  body,
                  createdAt: `${hh}:${mm}`,
                },
              ],
            }
          : c
      )
    );
  };

  const handleSaveTenant = (updated: Tenant) => {
    setTenants((prev) =>
      prev.map((t) => (t.id === updated.id ? updated : t))
    );
  };

  const handleSaveUserPrompt = (userId: number, customSystemPrompt: string) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, customSystemPrompt } : u))
    );
  };

  const handleCreateUser = (data: Omit<UserAccount, "id" | "lastLoginAt">) => {
    const nextId = users.reduce((max, u) => Math.max(max, u.id), 0) + 1;
    setUsers((prev) => [
      ...prev,
      {
        ...data,
        id: nextId,
        lastLoginAt: "Baru dibuat",
      },
    ]);
  };

  const handleUpdateUser = (updated: UserAccount) => {
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
  };

  const handleDeleteUser = (id: number) => {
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
      <main className="min-w-0 flex-1 overflow-hidden">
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
