import { NextResponse } from "next/server";
import { z } from "zod";
import { createEvalUserAndToken, toPublicUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const evalProfileSchema = z.object({
  diet: z.enum(["veg", "jain", "eggetarian", "nonveg"]).optional(),
  allergens: z.array(z.string()).optional(),
  city: z.string().optional(),
  budget: z.number().positive().optional(),
  default_budget: z.number().positive().optional(),
  address: z.string().optional(),
  name: z.string().optional(),
});

/**
 * REQUIRED automated-test contract:
 * POST /api/eval/token
 * Body: {"diet": "veg" | "jain" | "eggetarian" | "nonveg", "allergens": [...], "city": "...", "budget": 500}
 * Creates a fresh isolated user with that profile and returns {"token": "..."} usable as MCP Bearer token.
 */
export async function POST(req: Request) {
  try {
    const rawBody = await req.json().catch(() => ({}));
    const parsed = evalProfileSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid profile payload",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { user, token } = await createEvalUserAndToken(parsed.data);
    return NextResponse.json(
      {
        token,
        user: toPublicUser(user),
      },
      { status: 200 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to create eval token";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
