import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveAuthUser } from "@/lib/auth";
import { createGroupOrder, getRestaurantById } from "@/lib/store";
import { makeShortCode } from "@/lib/utils";
import type { GroupOrderRecord } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createGroupSchema = z.object({
  title: z.string().min(1).max(80).optional(),
  restaurant_id: z.string().optional(),
  diet_filter: z.enum(["veg", "jain", "eggetarian", "nonveg"]).nullable().optional(),
});

export async function POST(req: Request) {
  const user = await resolveAuthUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const parsed = createGroupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid group order request" }, { status: 400 });
  }

  let restaurantId: string | null = null;
  let restaurantName: string | null = null;
  if (parsed.data.restaurant_id) {
    const r = getRestaurantById(parsed.data.restaurant_id);
    if (!r) {
      return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
    }
    if (!r.is_open) {
      return NextResponse.json({ error: `${r.name} is currently closed.` }, { status: 422 });
    }
    restaurantId = r.id;
    restaurantName = r.name;
  }

  const group: GroupOrderRecord = {
    code: makeShortCode(6),
    host_user_id: user.id,
    host_name: user.name,
    title: parsed.data.title?.trim() || `${user.name.split(" ")[0]}'s Group Order`,
    city: user.city,
    restaurant_id: restaurantId,
    restaurant_name: restaurantName,
    diet_filter: parsed.data.diet_filter ?? null,
    items: [],
    status: "OPEN",
    created_at: new Date().toISOString(),
  };

  await createGroupOrder(group);
  return NextResponse.json({ group, share_path: `/group/${group.code}` }, { status: 201 });
}
