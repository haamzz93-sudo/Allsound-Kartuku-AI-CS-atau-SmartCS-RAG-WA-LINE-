import fs from "node:fs";
import path from "node:path";
import makeWASocket, {
  DisconnectReason,
  downloadMediaMessage,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
} from "@whiskeysockets/baileys";
import pino from "pino";
import qrcode from "qrcode-terminal";

// Baca WEBHOOK_SECRET dari root .env jika tidak di-set via environment
function loadEnvSecret() {
  if (process.env.WEBHOOK_SECRET) return process.env.WEBHOOK_SECRET;
  const rootEnvPath = path.resolve(process.cwd(), "..", ".env");
  if (!fs.existsSync(rootEnvPath)) return "";
  const lines = fs.readFileSync(rootEnvPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    if (line.trim().startsWith("WEBHOOK_SECRET=")) {
      return line.trim().slice("WEBHOOK_SECRET=".length).replace(/^['"]|['"]$/g, "");
    }
  }
  return "";
}

const API_URL =
  process.env.SMARTCS_INBOUND_URL || "http://localhost:3000/api/rag/inbound";
const WEBHOOK_SECRET = loadEnvSecret();
const TENANT_ID = Number(process.env.TENANT_ID || 1);
const INSTANCE_NAME = process.env.INSTANCE_NAME || "allsound-main";
const AUTH_DIR = path.resolve(process.cwd(), "auth_info");

// Anti double-reply & deteksi pesan keluar dari bot sendiri (bukan admin HP)
const seenIds = new Set();
const botSentIds = new Set();
const logger = pino({ level: "silent" });

async function postToRag(payload) {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(WEBHOOK_SECRET ? { "X-Webhook-Secret": WEBHOOK_SECRET } : {}),
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    console.error(`[WA-BRIDGE] API error HTTP ${res.status}`);
    return null;
  }
  return res.json();
}

function extractText(msg) {
  const m = msg.message;
  if (!m) return "";
  return (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    ""
  ).trim();
}

async function startBridge() {
  fs.mkdirSync(AUTH_DIR, { recursive: true });
  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    logger,
    browser: ["SmartCS RAG", "Chrome", "1.0.0"],
    printQRInTerminal: false,
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.clear();
      console.log("\n=== SCAN QR CODE INI DARI WHATSAPP DI HP KAMU ===");
      console.log("WhatsApp -> Perangkat Tertaut -> Tautkan Perangkat\n");
      qrcode.generate(qr, { small: true });
    }

    if (connection === "open") {
      console.log(`[WA-BRIDGE] TERHUBUNG ke WhatsApp! Instance: ${INSTANCE_NAME}`);
      console.log(`[WA-BRIDGE] Forward pesan ke: ${API_URL}`);
    }

    if (connection === "close") {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const loggedOut = statusCode === DisconnectReason.loggedOut;
      console.log(
        `[WA-BRIDGE] Koneksi terputus (code: ${statusCode ?? "unknown"}).`
      );
      if (!loggedOut) {
        console.log("[WA-BRIDGE] Menyambung ulang otomatis dalam 3 detik...");
        setTimeout(() => startBridge(), 3000);
      } else {
        console.log(
          "[WA-BRIDGE] Logout dari HP. Hapus folder auth_info/ lalu jalankan ulang untuk scan QR baru."
        );
      }
    }
  });

  sock.ev.on("messages.upsert", async ({ messages, type }) => {
    if (type !== "notify") return;

    for (const msg of messages) {
      const msgId = msg.key.id;
      const jid = msg.key.remoteJid || "";

      // Abaikan status broadcast dan grup agar tidak spam
      if (!jid || jid === "status@broadcast" || jid.endsWith("@g.us")) continue;
      if (msgId && seenIds.has(msgId)) continue;
      if (msgId) {
        seenIds.add(msgId);
        if (seenIds.size > 500) seenIds.delete(seenIds.values().next().value);
      }

      const customerId = jid.replace("@s.whatsapp.net", "");
      const customerName = msg.pushName || customerId;
      let text = extractText(msg);
      const audioMsg = msg.message?.audioMessage;
      let audioBase64 = null;
      let audioMimeType = null;

      // Jika pesan berasal dari akun bot sendiri:
      // Abaikan bila ID tersebut dikirim oleh bot (bukan balasan manual admin dari HP)!
      if (msg.key.fromMe) {
        if (msgId && botSentIds.has(msgId)) {
          botSentIds.delete(msgId);
          continue;
        }
        try {
          await postToRag({
            event: "from_me",
            tenantId: TENANT_ID,
            instanceName: INSTANCE_NAME,
            customerId,
            customerName,
            text,
          });
          console.log(`[ADMIN-HP] ${customerId}: bot dijeda (HUMAN_TAKEOVER).`);
        } catch (err) {
          console.error("[WA-BRIDGE] Gagal kirim event from_me:", err.message);
        }
        continue;
      }

      if (!text && audioMsg) {
        try {
          const buffer = await downloadMediaMessage(
            msg,
            "buffer",
            {},
            { logger, reuploadRequest: sock.updateMediaMessage }
          );
          if (buffer && buffer.length <= 5 * 1024 * 1024) {
            audioBase64 = buffer.toString("base64");
            audioMimeType = audioMsg.mimetype || "audio/ogg";
            console.log(
              `[IN-VOICE] ${customerName} (${customerId}): ${buffer.length} bytes (${audioMimeType})`
            );
          } else {
            console.log(`[SKIP-VOICE] ${customerId}: ukuran audio terlalu besar`);
            continue;
          }
        } catch (err) {
          console.error("[WA-BRIDGE] Gagal unduh voice note:", err.message);
          continue;
        }
      }

      if (!text && !audioBase64) continue;
      if (text) {
        console.log(`[IN] ${customerName} (${customerId}): ${text}`);
      }

      try {
        const result = await postToRag({
          event: "message",
          tenantId: TENANT_ID,
          instanceName: INSTANCE_NAME,
          customerId,
          customerName,
          text,
          ...(audioBase64 ? { audioBase64, audioMimeType } : {}),
        });

        if (!result?.shouldReply || !result.replyText) {
          console.log(
            `[SKIP] ${customerId} -> ${result?.decision ?? "NO_REPLY"}`
          );
          continue;
        }

        // Typing indicator + jeda natural sebelum balas
        const delayMs = Math.min(Math.max(Number(result.delayMs ?? 2500), 800), 6000);
        await sock.sendPresenceUpdate("composing", jid);
        await new Promise((r) => setTimeout(r, delayMs));
        const sent = await sock.sendMessage(jid, { text: result.replyText });
        if (sent?.key?.id) {
          botSentIds.add(sent.key.id);
          if (botSentIds.size > 500) botSentIds.delete(botSentIds.values().next().value);
        }
        await sock.sendPresenceUpdate("paused", jid);
        console.log(`[OUT] ${customerId}: ${result.replyText}`);
      } catch (err) {
        console.error("[WA-BRIDGE] Error proses pesan:", err.message);
      }
    }
  });
}

startBridge();
