import { NextResponse } from "next/server";
import { clearSessionCookie, revokeRequestSession } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  await revokeRequestSession(req);
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
