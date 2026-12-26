import { NextResponse } from "next/server";
import { resolveAuthUser } from "@/lib/auth";
import { clearCart, viewCart } from "@/lib/commerce";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await resolveAuthUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const cart = await viewCart(user);
  return NextResponse.json(cart);
}

export async function DELETE(req: Request) {
  const user = await resolveAuthUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const cart = await clearCart(user);
  return NextResponse.json(cart);
}
