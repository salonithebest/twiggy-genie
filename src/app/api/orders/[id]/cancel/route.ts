import { NextResponse } from "next/server";
import { resolveAuthUser } from "@/lib/auth";
import { cancelOrder } from "@/lib/commerce";
import { GuardrailError } from "@/lib/guardrails";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await resolveAuthUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  try {
    const order = await cancelOrder(user, id, body?.reason);
    return NextResponse.json(order);
  } catch (err) {
    if (err instanceof GuardrailError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.code === "ORDER_NOT_FOUND" ? 404 : 422 }
      );
    }
    return NextResponse.json({ error: "Failed to cancel order" }, { status: 500 });
  }
}
