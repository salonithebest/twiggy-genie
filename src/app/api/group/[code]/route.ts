import { NextResponse } from "next/server";
import { z } from "zod";
import { checkDishSafety, checkRestaurantOpen } from "@/lib/guardrails";
import {
  getDishById,
  getDishesByRestaurantId,
  getGroupOrder,
  getRestaurantById,
  listAllRestaurants,
  updateGroupOrder,
} from "@/lib/store";
import { makeId } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const group = await getGroupOrder(code);
  if (!group) {
    return NextResponse.json({ error: "Group order not found" }, { status: 404 });
  }

  const restaurants = group.restaurant_id
    ? [getRestaurantById(group.restaurant_id)].filter(Boolean)
    : listAllRestaurants()
        .filter((r) => r.is_open && r.city.toLowerCase() === group.city.toLowerCase())
        .slice(0, 12);

  const menu = restaurants.flatMap((r) =>
    r
      ? getDishesByRestaurantId(r.id)
          .filter((d) =>
            group.diet_filter
              ? checkDishSafety(d, { diet: group.diet_filter, allergens: [] }).safe
              : true
          )
          .slice(0, group.restaurant_id ? 25 : 4)
          .map((d) => ({ ...d, restaurant_name: r.name }))
      : []
  );

  return NextResponse.json({
    group,
    restaurants: restaurants.filter(Boolean).map((r) => ({
      id: r!.id,
      name: r!.name,
      cuisine: r!.cuisine,
      rating: r!.rating,
      is_open: r!.is_open,
    })),
    dishes: menu,
    total: group.items.reduce((s, i) => s + i.unit_price * i.quantity, 0),
  });
}

const addGroupItemSchema = z.object({
  member_name: z.string().min(1).max(40),
  dish_id: z.string().min(1),
  quantity: z.number().int().min(1).max(20).optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const group = await getGroupOrder(code);
  if (!group) {
    return NextResponse.json({ error: "Group order not found" }, { status: 404 });
  }
  if (group.status !== "OPEN") {
    return NextResponse.json(
      { error: "This group order has already been merged into the host's cart." },
      { status: 422 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = addGroupItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide your name and a valid dish." }, { status: 400 });
  }

  const dish = getDishById(parsed.data.dish_id.trim().toUpperCase());
  if (!dish) {
    return NextResponse.json({ error: "Dish not found" }, { status: 404 });
  }
  const rest = getRestaurantById(dish.restaurant_id);
  if (!rest) {
    return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
  }
  const openCheck = checkRestaurantOpen(rest);
  if (!openCheck.open) {
    return NextResponse.json({ error: openCheck.reason }, { status: 422 });
  }
  if (group.diet_filter) {
    const safety = checkDishSafety(dish, { diet: group.diet_filter, allergens: [] });
    if (!safety.safe) {
      return NextResponse.json(
        { error: `Group diet filter (${group.diet_filter}) blocked this dish: ${safety.reasons.join(" ")}` },
        { status: 422 }
      );
    }
  }

  const newItem = {
    id: makeId("gi"),
    member_name: parsed.data.member_name.trim(),
    dish_id: dish.id,
    dish_name: dish.name,
    restaurant_id: rest.id,
    restaurant_name: rest.name,
    unit_price: dish.price,
    quantity: parsed.data.quantity ?? 1,
    veg_type: dish.veg_type,
    jain_friendly: dish.jain_friendly,
    allergens: dish.allergens,
    added_at: new Date().toISOString(),
  };

  const updated = await updateGroupOrder(group.code, {
    items: [...group.items, newItem],
  });

  return NextResponse.json({
    group: updated,
    total: (updated?.items ?? []).reduce((s, i) => s + i.unit_price * i.quantity, 0),
  });
}
