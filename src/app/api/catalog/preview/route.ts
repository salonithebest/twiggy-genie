import { NextResponse } from "next/server";
import { getCityCoords, normalizeCity } from "@/lib/geo";
import { searchRestaurants } from "@/lib/commerce";
import { normalizeAllergens, normalizeDiet } from "@/lib/guardrails";
import type { UserRecord } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Public read-only catalog preview so visitors see real food, real prices,
 * and real ETAs BEFORE filling a full profile. Zero user data is exposed.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const city = normalizeCity(url.searchParams.get("city") || "Bengaluru");
  const coords = getCityCoords(city);
  const diet = normalizeDiet(url.searchParams.get("diet") || "nonveg");
  const allergensParam = url.searchParams.get("allergens");
  const allergens = allergensParam ? normalizeAllergens(allergensParam.split(",")) : [];
  const maxPriceRaw = url.searchParams.get("max_price");
  const maxPrice = maxPriceRaw ? Number(maxPriceRaw) : undefined;
  const cuisine = url.searchParams.get("cuisine") || undefined;
  const query = url.searchParams.get("q") || undefined;
  const sortBy = (url.searchParams.get("sort_by") as "rating" | "eta" | "price") || "rating";

  const guestUser: UserRecord = {
    id: "guest_preview",
    email: "guest@preview.local",
    name: "Guest",
    password_hash: "",
    address: city,
    city,
    lat: coords.lat,
    lng: coords.lng,
    diet,
    allergens,
    default_budget: maxPrice && Number.isFinite(maxPrice) ? maxPrice : 1000,
    is_eval: false,
    created_at: new Date().toISOString(),
  };

  const result = await searchRestaurants(guestUser, {
    city,
    cuisine,
    query,
    open_only: true,
    veg_only: diet === "veg",
    jain_only: diet === "jain",
    max_price: maxPrice && Number.isFinite(maxPrice) ? maxPrice : undefined,
    sort_by: sortBy,
    limit: 20,
  });

  // Flatten top unique real dishes for the "Now Showing" poster rail
  const dishes = result.restaurants
    .flatMap((r) =>
      r.matching_dishes.slice(0, 2).map((d) => ({
        id: d.id,
        name: d.name,
        restaurant_id: r.id,
        restaurant_name: r.name,
        cuisine: r.cuisine,
        city: r.city,
        price: d.price,
        rating: d.rating,
        prep_minutes: d.prep_minutes,
        eta_minutes: d.eta_minutes,
        spice_level: d.spice_level,
        veg_type: d.veg_type,
        jain_friendly: d.jain_friendly,
        allergens: d.allergens,
        is_open: r.is_open,
        safe_for_user: d.safe_for_user,
      }))
    )
    .slice(0, 18);

  return NextResponse.json({
    city,
    diet,
    total_restaurants: result.total_matches,
    restaurants: result.restaurants.slice(0, 12).map((r) => ({
      id: r.id,
      name: r.name,
      city: r.city,
      cuisine: r.cuisine,
      rating: r.rating,
      eta_minutes: r.eta_minutes,
      is_open: r.is_open,
      safe_dish_count: r.safe_dish_count,
    })),
    dishes,
  });
}
