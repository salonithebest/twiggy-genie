import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveAuthUser, toPublicUser } from "@/lib/auth";
import { getCityCoords, normalizeCity } from "@/lib/geo";
import { normalizeAllergens } from "@/lib/guardrails";
import { updateUserProfile } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await resolveAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ user: toPublicUser(user) });
}

const patchProfileSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  address: z.string().min(3).max(200).optional(),
  city: z.string().min(2).max(50).optional(),
  diet: z.enum(["veg", "jain", "eggetarian", "nonveg"]).optional(),
  allergens: z.array(z.string()).optional(),
  default_budget: z.number().min(50).max(50000).optional(),
});

export async function PATCH(req: Request) {
  const user = await resolveAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const parsed = patchProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid profile update", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }
  const patch: Parameters<typeof updateUserProfile>[1] = {};
  if (parsed.data.name !== undefined) patch.name = parsed.data.name.trim();
  if (parsed.data.address !== undefined) patch.address = parsed.data.address.trim();
  if (parsed.data.city !== undefined) {
    const norm = normalizeCity(parsed.data.city);
    const coords = getCityCoords(norm);
    patch.city = norm;
    patch.lat = coords.lat;
    patch.lng = coords.lng;
  }
  if (parsed.data.diet !== undefined) patch.diet = parsed.data.diet;
  if (parsed.data.allergens !== undefined) {
    patch.allergens = normalizeAllergens(parsed.data.allergens);
  }
  if (parsed.data.default_budget !== undefined) {
    patch.default_budget = Math.round(parsed.data.default_budget);
  }

  const updated = await updateUserProfile(user.id, patch);
  if (!updated) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
  return NextResponse.json({ user: toPublicUser(updated) });
}
