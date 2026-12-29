import { NextResponse } from "next/server";
import { resolvePasswordChangeRequest } from "@/lib/db";
import { requireSession } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession(["super_admin", "tenant_admin"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = (await req.json()) as { action?: "approve" | "reject" };
  if (body.action !== "approve" && body.action !== "reject") {
    return NextResponse.json({ error: "Aksi tidak valid." }, { status: 400 });
  }

  const tid = auth.user.role === "super_admin" ? null : auth.user.tenantId;
  const res = resolvePasswordChangeRequest(Number(id), body.action, tid);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 400 });
  }
  return NextResponse.json({ updated: true, action: body.action });
}
