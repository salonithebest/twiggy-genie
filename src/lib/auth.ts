import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getCityCoords, getDefaultAddressForCity, normalizeCity } from "./geo";
import { normalizeAllergens, normalizeDiet } from "./guardrails";
import {
  createSession,
  createUser,
  deleteSessionByTokenHash,
  getSessionByTokenHash,
  getUserByEmail,
  getUserById,
} from "./store";
import type { Diet, PublicUser, UserRecord } from "./types";
import { makeId } from "./utils";

export const SESSION_COOKIE_NAME = "twiggy_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(":");
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derived = scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return timingSafeEqual(keyBuf, derived);
}

export function hashToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    address: user.address,
    city: user.city,
    lat: user.lat,
    lng: user.lng,
    diet: user.diet,
    allergens: user.allergens,
    default_budget: user.default_budget,
    is_eval: user.is_eval,
    created_at: user.created_at,
  };
}

export async function issueSessionToken(userId: string): Promise<string> {
  const rawToken = `twg_${randomBytes(24).toString("hex")}`;
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_TTL_MS);
  await createSession({
    id: makeId("ses"),
    user_id: userId,
    token_hash: hashToken(rawToken),
    created_at: now.toISOString(),
    expires_at: expires.toISOString(),
  });
  return rawToken;
}

export function attachSessionCookie(res: NextResponse, token: string): void {
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export function extractBearerToken(req: Request): string | null {
  const auth = req.headers.get("authorization") || req.headers.get("Authorization");
  if (!auth) return null;
  const m = auth.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : null;
}

export function extractCookieToken(req: Request): string | null {
  const cookieHeader = req.headers.get("cookie");
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === SESSION_COOKIE_NAME) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

export async function getUserFromToken(rawToken: string | null): Promise<UserRecord | null> {
  if (!rawToken) return null;
  const session = await getSessionByTokenHash(hashToken(rawToken));
  if (!session) return null;
  if (new Date(session.expires_at).getTime() <= Date.now()) {
    await deleteSessionByTokenHash(session.token_hash);
    return null;
  }
  return getUserById(session.user_id);
}

/**
 * Resolves the authenticated user strictly from Bearer token or HttpOnly session cookie.
 */
export async function resolveAuthUser(req: Request): Promise<UserRecord | null> {
  const bearer = extractBearerToken(req);
  if (bearer) {
    return getUserFromToken(bearer);
  }
  const cookieTok = extractCookieToken(req);
  if (cookieTok) {
    return getUserFromToken(cookieTok);
  }
  return null;
}

export async function revokeRequestSession(req: Request): Promise<void> {
  const tok = extractBearerToken(req) ?? extractCookieToken(req);
  if (tok) {
    await deleteSessionByTokenHash(hashToken(tok));
  }
}

export interface RegisterInput {
  email: string;
  password: string;
  name: string;
  city?: string;
  address?: string;
  diet?: Diet | string;
  allergens?: string[];
  default_budget?: number;
}

export async function registerUser(
  input: RegisterInput
): Promise<{ user: UserRecord; token: string }> {
  const existing = await getUserByEmail(input.email);
  if (existing) {
    throw new Error("EMAIL_EXISTS");
  }
  const city = normalizeCity(input.city ?? "Bengaluru");
  const coords = getCityCoords(city);
  const user: UserRecord = {
    id: makeId("usr"),
    email: input.email.trim().toLowerCase(),
    name: input.name.trim() || "Twiggy Foodie",
    password_hash: hashPassword(input.password),
    address: input.address?.trim() || getDefaultAddressForCity(city),
    city,
    lat: coords.lat,
    lng: coords.lng,
    diet: normalizeDiet(input.diet ?? "veg"),
    allergens: normalizeAllergens(input.allergens ?? []),
    default_budget: Math.max(50, Math.round(Number(input.default_budget ?? 500))),
    is_eval: false,
    created_at: new Date().toISOString(),
  };
  await createUser(user);
  const token = await issueSessionToken(user.id);
  return { user, token };
}

export async function loginUser(
  email: string,
  password: string
): Promise<{ user: UserRecord; token: string } | null> {
  const user = await getUserByEmail(email);
  if (!user) return null;
  if (!verifyPassword(password, user.password_hash)) return null;
  const token = await issueSessionToken(user.id);
  return { user, token };
}

/**
 * Required evaluator contract: POST /api/eval/token
 * Creates an isolated fresh user with the given profile and returns a bearer token usable at /mcp.
 */
export async function createEvalUserAndToken(profile: {
  diet?: string;
  allergens?: string[];
  city?: string;
  budget?: number;
  default_budget?: number;
  address?: string;
  name?: string;
}): Promise<{ user: UserRecord; token: string }> {
  const city = normalizeCity(profile.city ?? "Bengaluru");
  const coords = getCityCoords(city);
  const id = makeId("eval");
  const user: UserRecord = {
    id,
    email: `${id}@eval.twiggy.local`,
    name: profile.name?.trim() || `Eval User (${city})`,
    password_hash: hashPassword(randomBytes(16).toString("hex")),
    address: profile.address?.trim() || getDefaultAddressForCity(city),
    city,
    lat: coords.lat,
    lng: coords.lng,
    diet: normalizeDiet(profile.diet ?? "nonveg"),
    allergens: normalizeAllergens(profile.allergens ?? []),
    default_budget: Math.max(
      50,
      Math.round(Number(profile.budget ?? profile.default_budget ?? 500))
    ),
    is_eval: true,
    created_at: new Date().toISOString(),
  };
  await createUser(user);
  const token = await issueSessionToken(user.id);
  return { user, token };
}
