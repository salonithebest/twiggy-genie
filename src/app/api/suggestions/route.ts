import { NextResponse } from "next/server";
import { resolveAuthUser } from "@/lib/auth";
import { getContextualSuggestions } from "@/lib/suggestions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await resolveAuthUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const bundle = await getContextualSuggestions(user);
  return NextResponse.json(bundle);
}
