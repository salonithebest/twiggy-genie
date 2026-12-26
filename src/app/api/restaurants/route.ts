import { NextResponse } from "next/server";
import { resolveAuthUser } from "@/lib/auth";
import { searchRestaurants } from "@/lib/commerce";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await resolveAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const url = new URL(req.url);
  const num = (k: string) => {
    const v = url.searchParams.get(k);
    return v !== null && v !== "" ? Number(v) : undefined;
  };
  const result = await searchRestaurants(user, {
    query: url.searchParams.get("q") ?? undefined,
    city: url.searchParams.get("city") ?? undefined,
    cuisine: url.searchParams.get("cuisine") ?? undefined,
    veg_only: url.searchParams.get("veg_only") === "true",
    jain_only: url.searchParams.get("jain_only") === "true",
    open_only: url.searchParams.get("open_only") === "true",
    all_cities: url.searchParams.get("all_cities") === "true",
    max_price: num("max_price"),
    max_eta_minutes: num("max_eta_minutes"),
    min_rating: num("min_rating"),
    min_spice: num("min_spice"),
    max_spice: num("max_spice"),
    sort_by: (url.searchParams.get("sort_by") as "rating" | "eta" | "price") || undefined,
    limit: num("limit") ?? 40,
  });
  return NextResponse.json(result);
}
