import { NextResponse } from "next/server";
import { resolveAuthUser } from "@/lib/auth";
import { previewOrder } from "@/lib/commerce";
import { GuardrailError } from "@/lib/guardrails";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const user = await resolveAuthUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const preview = await previewOrder(user);
    return NextResponse.json(preview);
  } catch (err) {
    if (err instanceof GuardrailError) {
      return NextResponse.json(
        { error: err.message, code: err.code, ...(err.details ?? {}) },
        { status: 422 }
      );
    }
    return NextResponse.json({ error: "Failed to preview order" }, { status: 500 });
  }
}
