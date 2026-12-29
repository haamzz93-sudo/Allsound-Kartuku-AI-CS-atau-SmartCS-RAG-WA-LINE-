import { NextResponse } from "next/server";
import { deleteUserRecord, updateUserRecord } from "@/lib/db";
import { requireSession } from "@/lib/security";
import type { UserAccount } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession(["super_admin", "tenant_admin"]);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const body = (await req.json()) as UserAccount;
    const updated: UserAccount = {
      ...body,
      id: Number(id),
      tenantId: body.role === "super_admin" ? null : body.tenantId,
    };
    updateUserRecord(updated);
    return NextResponse.json({ data: updated });
  } catch (error) {
    console.error("SQLite PUT /api/users/[id] failed:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui akun di SQLite." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession(["super_admin", "tenant_admin"]);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    deleteUserRecord(Number(id));
    return NextResponse.json({ deleted: true, id: Number(id) });
  } catch (error) {
    console.error("SQLite DELETE /api/users/[id] failed:", error);
    return NextResponse.json(
      { error: "Gagal menghapus akun dari SQLite." },
      { status: 500 }
    );
  }
}
