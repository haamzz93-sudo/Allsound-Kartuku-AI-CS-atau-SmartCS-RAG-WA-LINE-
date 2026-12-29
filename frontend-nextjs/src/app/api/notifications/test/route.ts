import { NextResponse } from "next/server";
import { requireSession } from "@/lib/security";
import { notifyCsEscalation } from "@/lib/notify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const auth = await requireSession(["super_admin", "tenant_admin"]);
  if (auth.error) return auth.error;

  const result = await notifyCsEscalation({
    conversationId: 0,
    customerName: `Tes Notifikasi (${auth.user.name})`,
    customerId: auth.user.email,
    channel: "system_test",
    eventType: "NEEDS_ADMIN",
    reason: "Uji coba pengiriman alert email CS dari tombol Lonceng Dashboard.",
    lastMessage: "Ini pesan tes otomatis dari SmartCS RAG.",
  });

  return NextResponse.json(result);
}
