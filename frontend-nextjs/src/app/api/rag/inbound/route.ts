import { NextResponse } from "next/server";
import {
  addBotMessageRecord,
  addInboundMessageRecord,
  findOrCreateConversationByExternalId,
  getBootstrapState,
  getStyleExamples,
  recordSkippedDecision,
  updateConversationModeRecord,
} from "@/lib/db";
import { runRagPipeline, transcribeAudioWithGemini } from "@/lib/rag-engine";
import { notifyCsEscalation } from "@/lib/notify";
import { safeSecretEqual } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Endpoint inbound resmi untuk `wa-bridge/` (Baileys) dan Evolution API lokal.
 * Dilindungi header X-Webhook-Secret.
 */
export async function POST(req: Request) {
  const expectedSecret = process.env.WEBHOOK_SECRET?.trim();
  if (expectedSecret) {
    const provided = req.headers.get("x-webhook-secret")?.trim() ?? "";
    if (!safeSecretEqual(provided, expectedSecret)) {
      return NextResponse.json({ error: "Unauthorized webhook" }, { status: 401 });
    }
  }

  try {
    const body = (await req.json()) as {
      event?: "message" | "from_me";
      tenantId?: number;
      instanceName?: string;
      customerId?: string;
      customerName?: string;
      text?: string;
      audioBase64?: string;
      audioMimeType?: string;
    };

    const tenantId = Number(body.tenantId ?? 1);
    const instanceName = body.instanceName?.trim() || "allsound-main";
    const customerId = body.customerId?.trim() ?? "";
    const customerName = body.customerName?.trim() || customerId;
    let text = body.text?.trim() ?? "";
    const isVoiceNote = Boolean(body.audioBase64);

    if (!customerId) {
      return NextResponse.json(
        { error: "customerId wajib diisi." },
        { status: 400 }
      );
    }

    const conv = findOrCreateConversationByExternalId(
      tenantId,
      "whatsapp_evolution",
      instanceName,
      customerId,
      customerName
    );

    const timestamp = new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });

    // Jika admin membalas langsung dari HP -> jeda bot otomatis
    if (body.event === "from_me") {
      updateConversationModeRecord(
        conv.id,
        "HUMAN_TAKEOVER",
        "SKIPPED_HUMAN_MODE",
        "Admin membalas langsung dari HP (fromMe=true). Bot dijeda otomatis."
      );
      return NextResponse.json({ shouldReply: false, decision: "SKIPPED_HUMAN_MODE" });
    }

    // Jika pesan berupa Voice Note (audio), transkripsikan via Gemini dulu
    if (!text && isVoiceNote && body.audioBase64) {
      if (body.audioBase64.length > 7_000_000) {
        return NextResponse.json({
          shouldReply: false,
          decision: "VOICE_TOO_LARGE",
        });
      }
      const { transcript } = await transcribeAudioWithGemini(
        body.audioBase64,
        body.audioMimeType || "audio/ogg"
      );
      if (!transcript) {
        addInboundMessageRecord(
          conv.id,
          "[Voice Note tidak terdengar jelas — dialihkan ke admin]",
          timestamp
        );
        const reason = "Voice note gagal ditranskripsi oleh Gemini. Dialihkan ke admin.";
        recordSkippedDecision(
          conv.id,
          timestamp,
          "SKIPPED_NOT_FOUND",
          null,
          null,
          reason,
          "NEEDS_ADMIN"
        );
        notifyCsEscalation({
          conversationId: conv.id,
          customerName,
          customerId,
          channel: conv.channel,
          eventType: "NEEDS_ADMIN",
          reason,
          lastMessage: "[Voice Note]",
        }).catch(() => {});
        return NextResponse.json({
          shouldReply: false,
          decision: "SKIPPED_NOT_FOUND",
          reason,
        });
      }
      text = transcript;
    }

    if (!text) {
      return NextResponse.json({ shouldReply: false, decision: "EMPTY_TEXT" });
    }

    addInboundMessageRecord(
      conv.id,
      isVoiceNote ? `[Voice Note] ${text}` : text,
      timestamp
    );

    const state = getBootstrapState();
    const tenant = state.tenants.find((t) => t.id === tenantId);
    if (!tenant) {
      return NextResponse.json({ shouldReply: false, decision: "TENANT_NOT_FOUND" });
    }

    const tenantProducts = state.products.filter((p) => p.tenantId === tenant.id);
    const assignedUser = state.users.find(
      (u) =>
        u.assignedInstance === instanceName && u.customSystemPrompt.trim() !== ""
    );

    const styleExamples = getStyleExamples(tenant.id);
    const rag = await runRagPipeline({
      tenant,
      systemPromptOverride: assignedUser?.customSystemPrompt,
      conversationMode: conv.mode,
      products: tenantProducts,
      messageText: text,
      lastMatchedSku: conv.matchedSku,
      styleExamples,
    });

    if (rag.decision === "REPLIED" && rag.replyText) {
      addBotMessageRecord(
        conv.id,
        rag.replyText,
        timestamp,
        rag.decision,
        rag.matchedSku,
        rag.similarityScore,
        rag.reason
      );
      return NextResponse.json({
        shouldReply: true,
        replyText: rag.replyText,
        delayMs: tenant.replyDelayMs,
        decision: rag.decision,
        matchedSku: rag.matchedSku,
        similarityScore: rag.similarityScore,
      });
    }

    const nextMode =
      rag.decision === "SKIPPED_HUMAN_MODE" ? "HUMAN_TAKEOVER" : "NEEDS_ADMIN";
    recordSkippedDecision(
      conv.id,
      timestamp,
      rag.decision,
      rag.matchedSku,
      rag.similarityScore,
      rag.reason,
      nextMode
    );

    // Kirim notifikasi ke CS (email & simpan log ke SQLite) tanpa memblokir error
    notifyCsEscalation({
      conversationId: conv.id,
      customerName,
      customerId,
      channel: conv.channel,
      eventType: nextMode,
      reason: rag.reason,
      lastMessage: text,
    }).catch(() => {});

    return NextResponse.json({
      shouldReply: false,
      decision: rag.decision,
      reason: rag.reason,
    });
  } catch (error) {
    console.error("POST /api/rag/inbound failed:", error);
    return NextResponse.json(
      { error: "Gagal memproses pesan masuk." },
      { status: 500 }
    );
  }
}
