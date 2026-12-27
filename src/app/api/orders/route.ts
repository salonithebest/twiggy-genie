import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveAuthUser } from "@/lib/auth";
import { listUserOrders, placeOrder } from "@/lib/commerce";
import { GuardrailError } from "@/lib/guardrails";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const placeSchema = z.object({
  confirmation_id: z.string().min(1),
  confirm_high_value: z.boolean().optional(),
  recipient_name: z.string().min(1).max(80).optional(),
  contact_phone: z.string().max(24).optional(),
  payment_method: z.enum(["cod", "upi", "card"]).optional(),
  delivery_note: z.string().max(200).optional(),
});

export async function GET(req: Request) {
  const user = await resolveAuthUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const orders = await listUserOrders(user);
  return NextResponse.json({ orders });
}

export async function POST(req: Request) {
  const user = await resolveAuthUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const parsed = placeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "confirmation_id from preview_order is required.", code: "MISSING_CONFIRMATION_ID" },
      { status: 400 }
    );
  }
  try {
    const order = await placeOrder(user, parsed.data);
    return NextResponse.json(order, { status: 201 });
  } catch (err) {
    if (err instanceof GuardrailError) {
      const status =
        err.code === "FORBIDDEN_CONFIRMATION_ID"
          ? 403
          : err.code === "HIGH_VALUE_CONFIRMATION_REQUIRED"
          ? 409
          : 422;
      return NextResponse.json(
        { error: err.message, code: err.code, ...(err.details ?? {}) },
        { status }
      );
    }
    return NextResponse.json({ error: "Failed to place order" }, { status: 500 });
  }
}
