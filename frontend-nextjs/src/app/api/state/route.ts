import { NextResponse } from "next/server";
import { getBootstrapState } from "@/lib/db";
import { requireSession } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  try {
    const state = getBootstrapState();
    if (auth.user.role !== "super_admin" && auth.user.tenantId !== null) {
      const tid = auth.user.tenantId;
      return NextResponse.json({
        ...state,
        tenants: state.tenants.filter((t) => t.id === tid),
        users: state.users.filter((u) => u.tenantId === tid),
        products: state.products.filter((p) => p.tenantId === tid),
        channels: state.channels.filter((c) => c.tenantId === tid),
        conversations: state.conversations.filter((c) => c.tenantId === tid),
      });
    }
    return NextResponse.json(state);
  } catch (error) {
    console.error("SQLite GET /api/state failed:", error);
    return NextResponse.json(
      { error: "Gagal membaca database SQLite lokal." },
      { status: 500 }
    );
  }
}
