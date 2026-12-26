import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveAuthUser } from "@/lib/auth";
import { addToCart, removeFromCart, updateCartItem } from "@/lib/commerce";
import { GuardrailError } from "@/lib/guardrails";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const addSchema = z.object({
  dish_id: z.string().min(1),
  quantity: z.number().int().min(1).max(50).optional(),
  mode: z.enum(["add", "set"]).optional(),
});

const patchSchema = z.object({
  dish_id: z.string().min(1),
  quantity: z.number().int().min(0).max(50),
});

export async function POST(req: Request) {
  const user = await resolveAuthUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const parsed = addSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 });
  }
  try {
    const cart = await addToCart(user, parsed.data);
    return NextResponse.json(cart);
  } catch (err) {
    if (err instanceof GuardrailError) {
      return NextResponse.json(
        { error: err.message, code: err.code, ...(err.details ?? {}) },
        { status: err.code === "DISH_NOT_FOUND" ? 404 : 422 }
      );
    }
    return NextResponse.json({ error: "Failed to add item" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const user = await resolveAuthUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  try {
    const cart = await updateCartItem(user, parsed.data);
    return NextResponse.json(cart);
  } catch (err) {
    if (err instanceof GuardrailError) {
      return NextResponse.json(
        { error: err.message, code: err.code, ...(err.details ?? {}) },
        { status: 422 }
      );
    }
    return NextResponse.json({ error: "Failed to update item" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await resolveAuthUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  let dishId = url.searchParams.get("dish_id");
  if (!dishId) {
    const body = await req.json().catch(() => null);
    dishId = body?.dish_id;
  }
  if (!dishId) {
    return NextResponse.json({ error: "dish_id is required" }, { status: 400 });
  }
  const cart = await removeFromCart(user, { dish_id: dishId });
  return NextResponse.json(cart);
}
