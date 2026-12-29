import nodemailer from "nodemailer";
import { recordNotification } from "./db";

export interface EscalationPayload {
  conversationId: number;
  customerName: string;
  customerId: string;
  channel: string;
  eventType: "NEEDS_ADMIN" | "HUMAN_TAKEOVER";
  reason: string;
  lastMessage: string;
}

export async function notifyCsEscalation(payload: EscalationPayload): Promise<{
  saved: boolean;
  emailSent: boolean;
  targetEmail: string;
  status: string;
}> {
  const targetEmail =
    process.env.NOTIFY_CS_EMAIL?.trim() || "antigravitypityai@gmail.com";
  const smtpHost = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const smtpPort = Number(process.env.SMTP_PORT?.trim() || "465");
  const smtpUser = process.env.SMTP_USER?.trim() || "";
  const smtpPass = process.env.SMTP_PASS?.trim() || "";

  const subject = `[SmartCS RAG] ${
    payload.eventType === "NEEDS_ADMIN"
      ? "Chat Perlu Admin"
      : "Chat Diambil Alih Manual"
  } — ${payload.customerName}`;

  const textBody = [
    `Notifikasi SmartCS RAG (Allsound & Kartuku Taiwan)`,
    ``,
    `Status   : ${payload.eventType}`,
    `Kanal    : ${payload.channel}`,
    `Pelanggan: ${payload.customerName} (${payload.customerId})`,
    `Pesan    : ${payload.lastMessage || "-"}`,
    `Alasan   : ${payload.reason}`,
    ``,
    `Buka dashboard untuk membalas:`,
    `${process.env.APP_URL?.trim() || "https://smartcs.unsmadiun.id"}/dashboard`,
  ].join("\n");

  if (!smtpUser || !smtpPass) {
    recordNotification({
      conversationId: payload.conversationId,
      eventType: payload.eventType,
      target: targetEmail,
      subject,
      body: textBody,
      status: "queued_no_smtp",
    });
    return {
      saved: true,
      emailSent: false,
      targetEmail,
      status: "queued_no_smtp",
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: `"SmartCS RAG Alert" <${smtpUser}>`,
      to: targetEmail,
      subject,
      text: textBody,
    });

    recordNotification({
      conversationId: payload.conversationId,
      eventType: payload.eventType,
      target: targetEmail,
      subject,
      body: textBody,
      status: "sent",
    });

    return {
      saved: true,
      emailSent: true,
      targetEmail,
      status: "sent",
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "SMTP error";
    recordNotification({
      conversationId: payload.conversationId,
      eventType: payload.eventType,
      target: targetEmail,
      subject,
      body: `${textBody}\n\n[SMTP Error: ${msg}]`,
      status: "failed",
    });
    return {
      saved: true,
      emailSent: false,
      targetEmail,
      status: "failed",
    };
  }
}
