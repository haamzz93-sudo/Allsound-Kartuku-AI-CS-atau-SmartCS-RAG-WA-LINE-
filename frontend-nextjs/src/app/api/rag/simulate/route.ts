import { NextResponse } from "next/server";
import {
  addBotMessageRecord,
  addInboundMessageRecord,
  getBootstrapState,
  getStyleExamples,
  recordSkippedDecision,
} from "@/lib/db";
import { runRagPipeline } from "@/lib/rag-engine";
import { requireSession } from "@/lib/security";
import { notifyCsEscalation } from "@/lib/notify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as {
      conversationId?: number;
      message?: string;
    };
    const conversationId = Number(body.conversationId);
    const message = body.message?.trim() ?? "";

    if (!conversationId || !message) {
      return NextResponse.json(
        { error: "conversationId dan pesan wajib diisi." },
        { status: 400 }
      );
    }

    const state = getBootstrapState();
    const conv = state.conversations.find((c) => c.id === conversationId);
    if (!conv) {
      return NextResponse.json(
        { error: "Percakapan tidak ditemukan." },
        { status: 404 }
      );
    }

    const tenant = state.tenants.find((t) => t.id === conv.tenantId);
    if (!tenant) {
      return NextResponse.json(
        { error: "Tenant tidak ditemukan." },
        { status: 404 }
      );
    }

    const tenantProducts = state.products.filter(
      (p) => p.tenantId === tenant.id
    );
    const assignedUser = state.users.find(
      (u) =>
        u.assignedInstance === conv.instanceName &&
        u.customSystemPrompt.trim() !== ""
    );

    const timestamp = new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });

    // Save inbound customer message first
    const inboundMsg = addInboundMessageRecord(conversationId, message, timestamp);

    // Run RAG + deterministic stock guard + Gemini (with few-shot style examples)
    const styleExamples = getStyleExamples(tenant.id);
    const rag = await runRagPipeline({
      tenant,
      systemPromptOverride: assignedUser?.customSystemPrompt,
      conversationMode: conv.mode,
      products: tenantProducts,
      messageText: message,
      lastMatchedSku: conv.matchedSku,
      styleExamples,
    });

    if (rag.decision === "REPLIED" && rag.replyText) {
      const botMsg = addBotMessageRecord(
        conversationId,
        rag.replyText,
        timestamp,
        rag.decision,
        rag.matchedSku,
        rag.similarityScore,
        rag.reason
      );
      return NextResponse.json({
        inboundMsg,
        botMsg,
        mode: conv.mode,
        rag,
      });
    }

    const nextMode =
      rag.decision === "SKIPPED_HUMAN_MODE" ? "HUMAN_TAKEOVER" : "NEEDS_ADMIN";
    recordSkippedDecision(
      conversationId,
      timestamp,
      rag.decision,
      rag.matchedSku,
      rag.similarityScore,
      rag.reason,
      nextMode
    );

    notifyCsEscalation({
      conversationId,
      customerName: conv.customerName,
      customerId: conv.customerId,
      channel: conv.channel,
      eventType: nextMode,
      reason: rag.reason,
      lastMessage: message,
    }).catch(() => {});

    return NextResponse.json({
      inboundMsg,
      botMsg: null,
      mode: nextMode,
      rag,
    });
  } catch (error) {
    console.error("POST /api/rag/simulate failed:", error);
    return NextResponse.json(
      { error: "Gagal menjalankan simulasi RAG." },
      { status: 500 }
    );
  }
}
