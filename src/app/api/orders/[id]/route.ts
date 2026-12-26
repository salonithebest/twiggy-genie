import { NextResponse } from "next/server";
import { resolveAuthUser } from "@/lib/auth";
import { trackOrder } from "@/lib/commerce";
import { GuardrailError } from "@/lib/guardrails";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await resolveAuthUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  try {
    const order = await trackOrder(user, id);
    return NextResponse.json(order);
  } catch (err) {
    if (err instanceof GuardrailError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 404 });
    }
    return NextResponse.json({ error: "Failed to track order" }, { status: 500 });
  }
}
