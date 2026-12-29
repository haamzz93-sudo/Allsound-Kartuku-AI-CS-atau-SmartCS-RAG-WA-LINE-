import { NextResponse } from "next/server";
import { getRecentNotifications } from "@/lib/db";
import { requireSession } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireSession(["super_admin", "tenant_admin", "cs_agent"]);
  if (auth.error) return auth.error;
  return NextResponse.json({ data: getRecentNotifications(30) });
}
