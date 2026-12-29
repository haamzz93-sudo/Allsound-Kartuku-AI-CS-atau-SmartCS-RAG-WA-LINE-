import { NextResponse } from "next/server";
import { updateTenantRecord } from "@/lib/db";
import { requireSession } from "@/lib/security";
import type { Tenant } from "@/lib/types";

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
    const body = (await req.json()) as Tenant;
    const updated: Tenant = { ...body, id: Number(id) };
    updateTenantRecord(updated);
    return NextResponse.json({ updated: true, data: updated });
  } catch (error) {
    console.error("SQLite PUT /api/tenants/[id] failed:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan pengaturan tenant ke SQLite." },
      { status: 500 }
    );
  }
}
