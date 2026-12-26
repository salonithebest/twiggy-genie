import { NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookie, registerUser, toPublicUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6, "Password must be at least 6 characters"),
  name: z.string().min(1).max(80),
  city: z.string().optional(),
  address: z.string().optional(),
  diet: z.enum(["veg", "jain", "eggetarian", "nonveg"]).optional(),
  allergens: z.array(z.string()).optional(),
  default_budget: z.number().min(50).max(50000).optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid signup fields", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }
    const { user, token } = await registerUser(parsed.data);
    const res = NextResponse.json({ user: toPublicUser(user), token }, { status: 201 });
    attachSessionCookie(res, token);
    return res;
  } catch (err) {
    if (err instanceof Error && err.message === "EMAIL_EXISTS") {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }
    console.error("[POST /api/auth/register] failed:", err);
    return NextResponse.json(
      {
        error:
          process.env.NODE_ENV === "development" && err instanceof Error
            ? `Registration failed: ${err.message}`
            : "Registration failed.",
      },
      { status: 500 }
    );
  }
}
