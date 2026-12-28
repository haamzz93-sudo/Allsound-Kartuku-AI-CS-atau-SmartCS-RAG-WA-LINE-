import { NextResponse } from "next/server";
import { getBootstrapState } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const state = getBootstrapState();
    return NextResponse.json(state);
  } catch (error) {
    console.error("SQLite GET /api/state failed:", error);
    return NextResponse.json(
      { error: "Gagal membaca database SQLite lokal." },
      { status: 500 }
    );
  }
}
