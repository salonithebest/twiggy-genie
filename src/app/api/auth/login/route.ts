import { NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookie, loginUser, toPublicUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Valid email and password are required." }, { status: 400 });
    }
    const result = await loginUser(parsed.data.email, parsed.data.password);
    if (!result) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }
    const res = NextResponse.json({ user: toPublicUser(result.user), token: result.token });
    attachSessionCookie(res, result.token);
    return res;
  } catch (err) {
    console.error("[POST /api/auth/login] failed:", err);
    return NextResponse.json(
      {
        error:
          process.env.NODE_ENV === "development" && err instanceof Error
            ? `Login failed: ${err.message}`
            : "Login failed.",
      },
      { status: 500 }
    );
  }
}
