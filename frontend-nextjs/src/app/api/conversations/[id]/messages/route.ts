import { NextResponse } from "next/server";
import { addAdminMessageRecord } from "@/lib/db";
import { requireSession } from "@/lib/security";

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
    const body = (await req.json()) as { body: string; timestamp: string };
    if (!body.body?.trim()) {
      return NextResponse.json(
        { error: "Pesan tidak boleh kosong." },
        { status: 400 }
      );
    }
    const created = addAdminMessageRecord(
      Number(id),
      body.body.trim(),
      body.timestamp
    );
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    console.error("SQLite POST /api/conversations/[id]/messages failed:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan pesan ke SQLite." },
      { status: 500 }
    );
  }
}
