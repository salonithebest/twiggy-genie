import { NextResponse } from "next/server";
import { resolveAuthUser } from "@/lib/auth";
import { addToCart, viewCart } from "@/lib/commerce";
import { GuardrailError } from "@/lib/guardrails";
import { getGroupOrder, updateGroupOrder } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const user = await resolveAuthUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { code } = await context.params;
  const group = await getGroupOrder(code);
  if (!group) {
    return NextResponse.json({ error: "Group order not found" }, { status: 404 });
  }
  if (group.host_user_id !== user.id) {
    return NextResponse.json({ error: "Only the host can merge this group order." }, { status: 403 });
  }

  const added: string[] = [];
  const blocked: { dish_name: string; member_name: string; reason: string }[] = [];

  for (const item of group.items) {
    try {
      await addToCart(user, { dish_id: item.dish_id, quantity: item.quantity, mode: "add" });
      added.push(`${item.quantity}x ${item.dish_name} (${item.member_name})`);
    } catch (err) {
      const reason = err instanceof GuardrailError ? err.message : "Could not add item";
      blocked.push({ dish_name: item.dish_name, member_name: item.member_name, reason });
    }
  }

  await updateGroupOrder(group.code, { status: "MERGED" });
  const cart = await viewCart(user);
  return NextResponse.json({ added, blocked, cart });
}
