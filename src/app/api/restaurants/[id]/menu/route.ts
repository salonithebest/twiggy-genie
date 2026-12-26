import { NextResponse } from "next/server";
import { resolveAuthUser } from "@/lib/auth";
import { getMenu } from "@/lib/commerce";
import { GuardrailError } from "@/lib/guardrails";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await resolveAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const url = new URL(req.url);
  const num = (k: string) => {
    const v = url.searchParams.get(k);
    return v !== null && v !== "" ? Number(v) : undefined;
  };
  try {
    const menu = await getMenu(user, {
      restaurant_id: id,
      query: url.searchParams.get("q") ?? undefined,
      veg_type: (url.searchParams.get("veg_type") as "veg" | "egg" | "nonveg") || undefined,
      jain_only: url.searchParams.get("jain_only") === "true",
      safe_only: url.searchParams.get("safe_only") === "true",
      max_price: num("max_price"),
      min_spice: num("min_spice"),
      max_spice: num("max_spice"),
    });
    return NextResponse.json(menu);
  } catch (err) {
    if (err instanceof GuardrailError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 404 });
    }
    return NextResponse.json({ error: "Failed to load menu" }, { status: 500 });
  }
}
