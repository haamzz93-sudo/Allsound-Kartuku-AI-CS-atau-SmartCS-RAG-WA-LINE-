import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  addStyleExample,
  deleteStyleExample,
  getSessionUser,
  getStyleExamples,
} from "@/lib/db";
import type { StyleLanguage } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_LANGS: StyleLanguage[] = ["id", "jv", "zh-TW", "mix"];

async function requireEditor() {
  const cookieStore = await cookies();
  const token = cookieStore.get("smartcs_session")?.value;
  const user = getSessionUser(token);
  if (!user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (user.role === "cs_agent") {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { user };
}

export async function GET(req: Request) {
  const auth = await requireEditor();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const requestedTenantId = Number(searchParams.get("tenantId") ?? "1");
  const tenantId =
    auth.user.role === "super_admin"
      ? requestedTenantId
      : (auth.user.tenantId ?? requestedTenantId);

  const examples = getStyleExamples(tenantId);
  return NextResponse.json({ data: examples });
}

export async function POST(req: Request) {
  const auth = await requireEditor();
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as {
      tenantId?: number;
      languageTag?: string;
      customerMessage?: string;
      adminReply?: string;
    };

    const requestedTenantId = Number(body.tenantId ?? 1);
    const tenantId =
      auth.user.role === "super_admin"
        ? requestedTenantId
        : (auth.user.tenantId ?? requestedTenantId);

    const languageTag = ALLOWED_LANGS.includes(body.languageTag as StyleLanguage)
      ? (body.languageTag as StyleLanguage)
      : "id";
    const customerMessage = body.customerMessage?.trim() ?? "";
    const adminReply = body.adminReply?.trim() ?? "";

    if (!customerMessage || !adminReply) {
      return NextResponse.json(
        { error: "Pesan pelanggan dan contoh balasan admin wajib diisi." },
        { status: 400 }
      );
    }

    const created = addStyleExample({
      tenantId,
      languageTag,
      customerMessage,
      adminReply,
    });
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/training failed:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan contoh training." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const auth = await requireEditor();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get("id") ?? "0");
  if (!id) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }

  deleteStyleExample(id);
  return NextResponse.json({ deleted: true });
}
