import { NextResponse } from "next/server";
import { updateConversationModeRecord } from "@/lib/db";
import { requireSession } from "@/lib/security";
import type { BotDecision, ConversationMode } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const body = (await req.json()) as {
      mode: ConversationMode;
      decision: BotDecision;
      reason: string;
    };
    updateConversationModeRecord(
      Number(id),
      body.mode,
      body.decision,
      body.reason
    );
    return NextResponse.json({ updated: true });
  } catch (error) {
    console.error("SQLite POST /api/conversations/[id]/mode failed:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui mode percakapan." },
      { status: 500 }
    );
  }
}
