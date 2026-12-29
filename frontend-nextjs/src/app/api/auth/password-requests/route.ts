import { NextResponse } from "next/server";
import {
  createPasswordChangeRequest,
  listPasswordChangeRequests,
} from "@/lib/db";
import {
  getClientIp,
  isLoginRateLimited,
  recordLoginFailure,
  requireSession,
} from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireSession(["super_admin", "tenant_admin"]);
  if (auth.error) return auth.error;
  const tid = auth.user.role === "super_admin" ? null : auth.user.tenantId;
  return NextResponse.json({ data: listPasswordChangeRequests(tid) });
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (isLoginRateLimited(ip)) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba lagi nanti." },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json()) as {
      email?: string;
      newPassword?: string;
      reason?: string;
    };
    const email = body.email?.trim() ?? "";
    const newPassword = body.newPassword ?? "";
    const reason = body.reason?.trim() ?? "";

    if (!email || newPassword.length < 6) {
      return NextResponse.json(
        { error: "Email valid dan password baru minimal 6 karakter wajib diisi." },
        { status: 400 }
      );
    }

    const res = createPasswordChangeRequest({ email, newPassword, reason });
    if (!res.ok) {
      recordLoginFailure(ip);
      // Pesan generik agar tidak membocorkan daftar email terdaftar
      return NextResponse.json({
        submitted: true,
        message: "Jika email terdaftar, permintaan telah diteruskan ke admin.",
      });
    }

    return NextResponse.json(
      {
        submitted: true,
        message: "Permintaan ubah password terkirim! Menunggu persetujuan (ACC) admin.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/auth/password-requests failed:", error);
    return NextResponse.json(
      { error: "Gagal mengirim permintaan ubah password." },
      { status: 500 }
    );
  }
}
