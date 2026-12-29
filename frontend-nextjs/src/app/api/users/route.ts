import { NextResponse } from "next/server";
import { createUserRecord } from "@/lib/db";
import { requireSession } from "@/lib/security";
import type { UserAccount } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const auth = await requireSession(["super_admin", "tenant_admin"]);
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as Omit<UserAccount, "id" | "lastLoginAt">;
    if (!body.name?.trim() || !body.email?.trim()) {
      return NextResponse.json(
        { error: "Nama dan email wajib diisi." },
        { status: 400 }
      );
    }
    const created = createUserRecord({
      tenantId: body.role === "super_admin" ? null : body.tenantId,
      name: body.name.trim(),
      email: body.email.trim(),
      role: body.role,
      assignedInstance: body.assignedInstance ?? "",
      customSystemPrompt: body.customSystemPrompt ?? "",
      isActive: Boolean(body.isActive),
    });
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error && error.message.includes("UNIQUE")
        ? "Email sudah terdaftar di SQLite."
        : "Gagal menambahkan akun ke SQLite.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
