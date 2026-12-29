"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, X, Check, KeyRound } from "lucide-react";
import { CustomSelect } from "@/components/CustomSelect";
import type { Tenant, UserAccount, UserRole } from "@/lib/types";

interface PasswordRequestItem {
  id: number;
  userId: number;
  userName: string;
  email: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

interface AccountsPanelProps {
  users: UserAccount[];
  tenants: Tenant[];
  currentRole: UserRole;
  activeTenantId: number;
  onCreate: (user: Omit<UserAccount, "id" | "lastLoginAt">) => void;
  onUpdate: (user: UserAccount) => void;
  onDelete: (id: number) => void;
}

const ROLE_META: Record<
  UserRole,
  { label: string; badgeClass: string; summary: string }
> = {
  super_admin: {
    label: "Super Admin",
    badgeClass: "bg-[var(--text-primary)] text-white",
    summary: "Akses penuh lintas tenant, CRUD semua akun, kanal, dan prompt.",
  },
  tenant_admin: {
    label: "Admin Toko",
    badgeClass: "bg-[var(--accent-soft)] text-[var(--accent)]",
    summary:
      "Kelola akun CS, produk, kanal, dan system prompt khusus tokonya sendiri.",
  },
  cs_agent: {
    label: "Agen CS",
    badgeClass: "bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
    summary:
      "Balas chat manual (takeover) dan lihat katalog produk (read-only).",
  },
};

const EMPTY_FORM = (
  tenantId: number
): Omit<UserAccount, "id" | "lastLoginAt"> => ({
  tenantId,
  name: "",
  email: "",
  role: "cs_agent",
  assignedInstance: "allsound-main",
  customSystemPrompt: "",
  isActive: true,
});

export function AccountsPanel({
  users,
  tenants,
  currentRole,
  activeTenantId,
  onCreate,
  onUpdate,
  onDelete,
}: AccountsPanelProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [form, setForm] = useState<Omit<UserAccount, "id" | "lastLoginAt">>(
    EMPTY_FORM(activeTenantId)
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [pwRequests, setPwRequests] = useState<PasswordRequestItem[]>([]);

  const canManage =
    currentRole === "super_admin" || currentRole === "tenant_admin";

  useEffect(() => {
    if (!canManage) return;
    let cancelled = false;
    fetch("/api/auth/password-requests", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { data: [] }))
      .then((json: { data?: PasswordRequestItem[] }) => {
        if (!cancelled) setPwRequests(json.data ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [canManage]);

  const handlePwAction = async (id: number, action: "approve" | "reject") => {
    const res = await fetch(`/api/auth/password-requests/${id}/action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (!res.ok) return;
    setPwRequests((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, status: action === "approve" ? "approved" : "rejected" }
          : r
      )
    );
    setNotice(
      action === "approve"
        ? "Permintaan ubah password DISETUJUI (ACC). Sesi lama user di-logout otomatis."
        : "Permintaan ubah password ditolak."
    );
  };

  const visibleUsers =
    currentRole === "super_admin"
      ? users
      : users.filter((u) => u.tenantId === activeTenantId);

  const getTenantName = (tenantId: number | null) => {
    if (tenantId === null) return "Semua Toko (Platform)";
    return tenants.find((t) => t.id === tenantId)?.name ?? `Tenant #${tenantId}`;
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM(activeTenantId));
    setShowForm(true);
    setNotice(null);
  };

  const openEdit = (user: UserAccount) => {
    setEditingId(user.id);
    setForm({
      tenantId: user.tenantId,
      name: user.name,
      email: user.email,
      role: user.role,
      assignedInstance: user.assignedInstance,
      customSystemPrompt: user.customSystemPrompt,
      isActive: user.isActive,
    });
    setShowForm(true);
    setNotice(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.name.trim() === "" || form.email.trim() === "") return;

    const normalizedTenant =
      form.role === "super_admin" ? null : (form.tenantId ?? activeTenantId);

    if (editingId !== null) {
      const existing = users.find((u) => u.id === editingId);
      if (!existing) return;
      onUpdate({
        ...existing,
        ...form,
        tenantId: normalizedTenant,
      });
      setNotice(`Akun "${form.name}" berhasil diperbarui (mode pratinjau lokal).`);
    } else {
      onCreate({
        ...form,
        tenantId: normalizedTenant,
      });
      setNotice(`Akun "${form.name}" berhasil ditambahkan (mode pratinjau lokal).`);
    }
    setShowForm(false);
    setEditingId(null);
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-transparent">
      <header className="liquid-panel flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-soft)] px-6 py-4">
        <div>
          <h1 className="text-base font-semibold text-[var(--text-primary)]">
            Manajemen Akun &amp; Role (RBAC SaaS)
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Atur hak akses lintas tenant dan override system prompt per akun.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="liquid-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
            Tambah Akun
          </button>
        )}
      </header>

      <div className="flex-1 space-y-5 overflow-y-auto p-6">
        {notice && (
          <div className="rounded-md border border-[var(--accent)]/25 bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs text-[var(--accent)]">
            {notice}
          </div>
        )}

        {/* Password change approval queue (synced with /login request form) */}
        {canManage && pwRequests.length > 0 && (
          <section className="liquid-glass rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.75} />
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Permintaan Ubah Password
              </h2>
              <span className="rounded bg-[var(--warn-bg)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--warn-ink)]">
                {pwRequests.filter((r) => r.status === "pending").length} Menunggu
              </span>
            </div>
            <div className="space-y-2">
              {pwRequests.map((req) => (
                <div
                  key={req.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/80 bg-white/55 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-[var(--text-primary)]">
                      {req.userName}{" "}
                      <span className="font-normal text-[var(--text-muted)]">
                        ({req.email}) · {req.createdAt}
                      </span>
                    </p>
                    {req.reason && (
                      <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                        Alasan: {req.reason}
                      </p>
                    )}
                  </div>
                  {req.status === "pending" ? (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handlePwAction(req.id, "approve")}
                        className="liquid-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium"
                      >
                        <Check className="h-3 w-3" strokeWidth={2} />
                        ACC
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePwAction(req.id, "reject")}
                        className="liquid-btn inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium text-[var(--danger-ink)]"
                      >
                        <X className="h-3 w-3" strokeWidth={2} />
                        Tolak
                      </button>
                    </div>
                  ) : (
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                        req.status === "approved"
                          ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "bg-[var(--danger-bg)] text-[var(--danger-ink)]"
                      }`}
                    >
                      {req.status === "approved" ? "Disetujui" : "Ditolak"}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Role summary strip */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {(["super_admin", "tenant_admin", "cs_agent"] as UserRole[]).map(
            (role) => (
              <div
                key={role}
                className="liquid-card rounded-2xl p-4"
              >
                <span
                  className={`inline-block rounded px-2 py-0.5 text-[11px] font-medium ${ROLE_META[role].badgeClass}`}
                >
                  {ROLE_META[role].label}
                </span>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {ROLE_META[role].summary}
                </p>
              </div>
            )
          )}
        </div>

        {/* Inline Create / Edit form */}
        {showForm && canManage && (
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-lg border border-[var(--accent)]/40 bg-[var(--bg-surface)] p-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                {editingId !== null ? "Edit Akun Pengguna" : "Tambah Akun Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                aria-label="Tutup form"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[var(--text-primary)]">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contoh: Siti Rahma"
                  className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs outline-none focus:border-[var(--accent)] focus:bg-[var(--bg-surface)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-primary)]">
                  Email Login
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="nama@toko.com"
                  className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs outline-none focus:border-[var(--accent)] focus:bg-[var(--bg-surface)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-primary)]">
                  Role Akses
                </label>
                <CustomSelect
                  value={form.role}
                  onChange={(val) =>
                    setForm({ ...form, role: val as UserRole })
                  }
                  options={[
                    ...(currentRole === "super_admin"
                      ? [
                          {
                            value: "super_admin",
                            label: "Super Admin (Platform)",
                            hint: "Akses seluruh tenant",
                          },
                        ]
                      : []),
                    {
                      value: "tenant_admin",
                      label: "Admin Toko (Tenant Admin)",
                      hint: "Kelola akun & prompt tokonya",
                    },
                    {
                      value: "cs_agent",
                      label: "Agen CS (Operator)",
                      hint: "Inbox & katalog read-only",
                    },
                  ]}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-primary)]">
                  Ruang Toko (Tenant)
                </label>
                <CustomSelect
                  disabled={
                    form.role === "super_admin" || currentRole !== "super_admin"
                  }
                  value={String(form.tenantId ?? activeTenantId)}
                  onChange={(val) =>
                    setForm({ ...form, tenantId: Number(val) })
                  }
                  options={tenants.map((t) => ({
                    value: String(t.id),
                    label: t.name,
                    hint: t.slug,
                  }))}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-primary)]">
                  Instance WA / LINE Ditugaskan
                </label>
                <input
                  type="text"
                  value={form.assignedInstance}
                  onChange={(e) =>
                    setForm({ ...form, assignedInstance: e.target.value })
                  }
                  placeholder="allsound-main"
                  className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 font-[family-name:var(--font-mono)] text-xs outline-none focus:border-[var(--accent)] focus:bg-[var(--bg-surface)]"
                />
              </div>
              <div className="flex items-end pb-1">
                <label className="inline-flex items-center gap-2 text-xs text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) =>
                      setForm({ ...form, isActive: e.target.checked })
                    }
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  Akun aktif (diizinkan masuk)
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-primary)]">
                Custom System Prompt per Akun (Opsional)
              </label>
              <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                Jika diisi, akan menimpa prompt default tenant untuk percakapan
                yang ditangani akun/instance ini.
              </p>
              <textarea
                rows={3}
                value={form.customSystemPrompt}
                onChange={(e) =>
                  setForm({ ...form, customSystemPrompt: e.target.value })
                }
                placeholder="Kosongkan untuk memakai prompt default tenant..."
                className="mt-1.5 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs leading-relaxed outline-none focus:border-[var(--accent)] focus:bg-[var(--bg-surface)]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-md border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                Batal
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
              >
                <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                {editingId !== null ? "Simpan Perubahan" : "Simpan Akun"}
              </button>
            </div>
          </form>
        )}

        {/* Accounts table */}
        <div className="liquid-glass overflow-x-auto rounded-2xl">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11px] font-medium text-[var(--text-muted)]">
                <th className="px-4 py-2.5">Pengguna</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Tenant</th>
                <th className="px-4 py-2.5">Instance</th>
                <th className="px-4 py-2.5">Prompt Khusus</th>
                <th className="px-4 py-2.5">Status</th>
                {canManage && <th className="px-4 py-2.5 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {visibleUsers.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManage ? 7 : 6}
                    className="px-4 py-8 text-center text-[var(--text-muted)]"
                  >
                    Belum ada akun untuk tenant ini.
                  </td>
                </tr>
              ) : (
                visibleUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-[var(--bg-canvas)]/60">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[var(--text-primary)]">
                        {u.name}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {u.email}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded px-2 py-0.5 text-[11px] font-medium ${ROLE_META[u.role].badgeClass}`}
                      >
                        {ROLE_META[u.role].label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">
                      {getTenantName(u.tenantId)}
                    </td>
                    <td className="px-4 py-3 font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-secondary)]">
                      {u.assignedInstance}
                    </td>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">
                      {u.customSystemPrompt ? (
                        <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent)]">
                          Override Aktif
                        </span>
                      ) : (
                        <span className="text-[11px] text-[var(--text-muted)]">
                          Default Tenant
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                          u.isActive
                            ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "bg-[var(--warn-bg)] text-[var(--warn-ink)]"
                        }`}
                      >
                        {u.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    {canManage && (
                      <td className="px-4 py-3 text-right">
                        {confirmDeleteId === u.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDelete(u.id);
                                setConfirmDeleteId(null);
                                setNotice(`Akun "${u.name}" telah dihapus.`);
                              }}
                              className="rounded bg-[var(--danger-bg)] px-2 py-1 text-[11px] font-medium text-[var(--danger-ink)]"
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded border border-[var(--border-hairline)] px-2 py-1 text-[11px] text-[var(--text-secondary)]"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(u)}
                              className="rounded p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                              aria-label={`Edit ${u.name}`}
                            >
                              <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(u.id)}
                              className="rounded p-1.5 text-[var(--text-secondary)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-ink)]"
                              aria-label={`Hapus ${u.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
