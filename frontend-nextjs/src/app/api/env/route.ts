import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSessionUser, SESSION_COOKIE_NAME } from "@/lib/db";
import { deleteEnvKey, readEnvEntries, upsertEnvKey } from "@/lib/env-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function requireSuperAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = getSessionUser(token);
  if (!user) {
    return NextResponse.json(
      { error: "Silakan login terlebih dahulu." },
      { status: 401 }
    );
  }
  if (user.role !== "super_admin") {
    return NextResponse.json(
      { error: "Akses ditolak. Hanya Super Admin yang dapat mengakses Env & API." },
      { status: 403 }
    );
  }
  return null;
}

export async function GET() {
  const denied = await requireSuperAdmin();
  if (denied) return denied;

  try {
    return NextResponse.json(readEnvEntries());
  } catch (error) {
    console.error("GET /api/env failed:", error);
    return NextResponse.json(
      { error: "Gagal membaca file .env lokal." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const denied = await requireSuperAdmin();
  if (denied) return denied;

  try {
    const body = (await req.json()) as { key?: string; value?: string };
    if (!body.key?.trim()) {
      return NextResponse.json(
        { error: "Nama variabel (KEY) wajib diisi." },
        { status: 400 }
      );
    }
    upsertEnvKey(body.key, body.value ?? "");
    return NextResponse.json(readEnvEntries(), { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Gagal menambah variabel env.",
      },
      { status: 400 }
    );
  }
}

export async function PUT(req: Request) {
  const denied = await requireSuperAdmin();
  if (denied) return denied;

  try {
    const body = (await req.json()) as { key?: string; value?: string };
    if (!body.key?.trim()) {
      return NextResponse.json(
        { error: "Nama variabel (KEY) wajib diisi." },
        { status: 400 }
      );
    }
    upsertEnvKey(body.key, body.value ?? "");
    return NextResponse.json(readEnvEntries());
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Gagal memperbarui variabel env.",
      },
      { status: 400 }
    );
  }
}

export async function DELETE(req: Request) {
  const denied = await requireSuperAdmin();
  if (denied) return denied;

  try {
    const body = (await req.json()) as { key?: string };
    if (!body.key?.trim()) {
      return NextResponse.json(
        { error: "Nama variabel (KEY) wajib diisi." },
        { status: 400 }
      );
    }
    deleteEnvKey(body.key);
    return NextResponse.json(readEnvEntries());
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Gagal menghapus variabel env.",
      },
      { status: 400 }
    );
  }
}
