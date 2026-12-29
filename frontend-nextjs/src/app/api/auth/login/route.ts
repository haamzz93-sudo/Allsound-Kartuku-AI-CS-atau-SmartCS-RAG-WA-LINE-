import { NextResponse } from "next/server";
import {
  authenticateUser,
  createSession,
  SESSION_COOKIE_NAME,
} from "@/lib/db";
import {
  clearLoginFailures,
  getClientIp,
  isLoginRateLimited,
  recordLoginFailure,
} from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (isLoginRateLimited(ip)) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan login gagal. Coba lagi dalam 15 menit." },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const email = body.email?.trim() ?? "";
    const password = body.password ?? "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email dan password wajib diisi." },
        { status: 400 }
      );
    }

    const user = authenticateUser(email, password);
    if (!user) {
      recordLoginFailure(ip);
      return NextResponse.json(
        { error: "Email, password, atau status akun tidak valid." },
        { status: 401 }
      );
    }

    clearLoginFailures(ip);
    const { token, expiresAt } = createSession(user.id);
    const res = NextResponse.json({ user });
    res.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: token,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      expires: new Date(expiresAt),
    });
    return res;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses login." },
      { status: 500 }
    );
  }
}
