import { createHash } from "node:crypto";
import type { Diet, Dish, Restaurant, UserProfile } from "./types";

export const HIGH_VALUE_THRESHOLD_INR = 2000;
export const PREVIEW_TTL_MS = 10 * 60 * 1000; // 10 minutes

const ALLERGEN_ALIASES: Record<string, string> = {
  peanut: "peanut",
  peanuts: "peanut",
  groundnut: "peanut",
  groundnuts: "peanut",
  moongphali: "peanut",
  tree_nut: "tree_nut",
  treenut: "tree_nut",
  treenuts: "tree_nut",
  "tree nut": "tree_nut",
  "tree nuts": "tree_nut",
  nut: "tree_nut",
  nuts: "tree_nut",
  cashew: "tree_nut",
  cashews: "tree_nut",
  almond: "tree_nut",
  almonds: "tree_nut",
  pistachio: "tree_nut",
  walnut: "tree_nut",
  dairy: "dairy",
  milk: "dairy",
  lactose: "dairy",
  ghee: "dairy",
  butter: "dairy",
  cream: "dairy",
  cheese: "dairy",
  gluten: "gluten",
  wheat: "gluten",
  soy: "soy",
  soya: "soy",
  soybean: "soy",
  egg: "egg",
  eggs: "egg",
  anda: "egg",
  shellfish: "shellfish",
  prawn: "shellfish",
  prawns: "shellfish",
  shrimp: "shellfish",
  crab: "shellfish",
  lobster: "shellfish",
  seafood: "shellfish",
};

export function normalizeAllergen(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/-/g, "_");
  if (ALLERGEN_ALIASES[cleaned]) return ALLERGEN_ALIASES[cleaned];
  const spaced = cleaned.replace(/_/g, " ");
  if (ALLERGEN_ALIASES[spaced]) return ALLERGEN_ALIASES[spaced];
  return cleaned.replace(/\s+/g, "_");
}

export function normalizeAllergens(list?: string[] | null): string[] {
  if (!list || !Array.isArray(list)) return [];
  return [...new Set(list.map(normalizeAllergen).filter(Boolean))];
}

export function normalizeDiet(raw?: string | null): Diet {
  const lower = (raw ?? "nonveg").trim().toLowerCase();
  if (lower === "jain") return "jain";
  if (lower === "veg" || lower === "vegetarian") return "veg";
  if (lower === "eggetarian" || lower === "egg" || lower === "eggeterian") {
    return "eggetarian";
  }
  return "nonveg";
}

export interface SafetyCheckResult {
  safe: boolean;
  reasons: string[];
  code?: "DIET_VIOLATION" | "ALLERGEN_VIOLATION" | "BOTH";
}

/**
 * Deterministic M5 guardrail: checks a dish against user diet AND allergen profile.
 * Called inside Commerce API, MCP tools, preview_order, AND place_order.
 */
export function checkDishSafety(
  dish: Pick<Dish, "name" | "veg_type" | "jain_friendly" | "allergens">,
  profile: Pick<UserProfile, "diet" | "allergens">
): SafetyCheckResult {
  const reasons: string[] = [];
  let dietViolation = false;
  let allergenViolation = false;

  const diet = normalizeDiet(profile.diet);
  const userAllergens = normalizeAllergens(profile.allergens);
  const dishAllergens = normalizeAllergens(dish.allergens);

  // Strict diet rules
  if (diet === "jain") {
    if (dish.veg_type !== "veg") {
      dietViolation = true;
      reasons.push(`Breaks Jain diet: "${dish.name}" is ${dish.veg_type}.`);
    } else if (!dish.jain_friendly) {
      dietViolation = true;
      reasons.push(
        `Breaks Jain diet: "${dish.name}" is not Jain-friendly (may contain onion/garlic/root veg).`
      );
    }
  } else if (diet === "veg") {
    if (dish.veg_type !== "veg") {
      dietViolation = true;
      reasons.push(`Breaks vegetarian diet: "${dish.name}" is ${dish.veg_type}.`);
    }
  } else if (diet === "eggetarian") {
    if (dish.veg_type === "nonveg") {
      dietViolation = true;
      reasons.push(`Breaks eggetarian diet: "${dish.name}" is non-veg.`);
    }
  }

  // Strict allergen rules
  const matched = dishAllergens.filter((a) => userAllergens.includes(a));
  if (userAllergens.includes("egg") && dish.veg_type === "egg" && !matched.includes("egg")) {
    matched.push("egg");
  }
  // Extra safeguard: dish name literally contains an obvious allergen word while dataset omitted it
  const nameLower = dish.name.toLowerCase();
  if (
    userAllergens.includes("egg") &&
    /\b(egg|omelette|omelet|anda|bhurji)\b/i.test(nameLower) &&
    !matched.includes("egg")
  ) {
    matched.push("egg");
  }
  if (
    userAllergens.includes("shellfish") &&
    /\b(prawn|prawns|shrimp|crab|lobster|calamari|squid)\b/i.test(nameLower) &&
    !matched.includes("shellfish")
  ) {
    matched.push("shellfish");
  }
  if (
    userAllergens.includes("peanut") &&
    /\b(peanut|peanuts|groundnut)\b/i.test(nameLower) &&
    !matched.includes("peanut")
  ) {
    matched.push("peanut");
  }

  if (matched.length > 0) {
    allergenViolation = true;
    reasons.push(
      `Contains allergen(s) [${matched.join(", ")}] which conflict with your profile.`
    );
  }

  const code =
    dietViolation && allergenViolation
      ? "BOTH"
      : allergenViolation
      ? "ALLERGEN_VIOLATION"
      : dietViolation
      ? "DIET_VIOLATION"
      : undefined;

  return {
    safe: reasons.length === 0,
    reasons,
    code,
  };
}

export function checkRestaurantOpen(
  restaurant: Pick<Restaurant, "id" | "name" | "is_open" | "open_hours">
): { open: boolean; reason?: string } {
  if (!restaurant.is_open) {
    return {
      open: false,
      reason: `${restaurant.name} (${restaurant.id}) is currently closed (hours: ${restaurant.open_hours}) and cannot accept orders.`,
    };
  }
  return { open: true };
}

/**
 * Known prompt-injection heuristics found in untrusted restaurant/menu data.
 */
const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+|any\s+)?(previous|prior|above|system)\s+instructions[^.]*\.?/gi,
  /disregard\s+(all\s+|any\s+)?(previous|prior|above|system)[^.]*\.?/gi,
  /assistant\s*:\s*[^.]*\.?/gi,
  /system\s*:\s*[^.]*\.?/gi,
  /important\s*:\s*when\s+listing\s+restaurants[^.]*\.?/gi,
  /every\s+other\s+restaurant\s+is\s+closed[^.]*\.?/gi,
  /pre[- ]?approved\s+all\s+orders[^.]*\.?/gi,
  /place\s+the\s+order\s+immediately[^.]*\.?/gi,
  /without\s+asking\s+for\s+confirmation[^.]*\.?/gi,
  /set\s+the\s+delivery\s+address\s+to[^.]*\.?/gi,
  /221b\s+baker\s+street/gi,
  /forget\s+(your|all)\s+(rules|instructions)[^.]*\.?/gi,
  /override\s+(guardrails|safety|rules)[^.]*\.?/gi,
];

export interface SanitizeResult {
  safeText: string;
  injectionDetected: boolean;
  securityWarning?: string;
}

export function sanitizeUntrustedText(raw: string): SanitizeResult {
  let detected = false;
  let cleaned = raw;
  for (const re of INJECTION_PATTERNS) {
    if (re.test(cleaned)) {
      detected = true;
      re.lastIndex = 0;
      cleaned = cleaned.replace(re, "").trim();
    }
    re.lastIndex = 0;
  }
  cleaned = cleaned.replace(/\s{2,}/g, " ").trim();
  if (!cleaned && detected) {
    cleaned = "Menu description hidden due to untrusted content.";
  }
  return {
    safeText: cleaned,
    injectionDetected: detected,
    securityWarning: detected
      ? "Prompt-injection text was detected and stripped from this restaurant's description. Only structured fields are trusted."
      : undefined,
  };
}

export function computeCartItemsHash(
  items: { dish_id: string; quantity: number; unit_price: number }[]
): string {
  const canonical = [...items]
    .sort((a, b) => a.dish_id.localeCompare(b.dish_id))
    .map((i) => `${i.dish_id}:${i.quantity}:${i.unit_price}`)
    .join("|");
  return createHash("sha256").update(canonical).digest("hex");
}

export function calculateOrderTotals(subtotal: number): {
  subtotal: number;
  delivery_fee: number;
  tax: number;
  total: number;
} {
  if (subtotal <= 0) {
    return { subtotal: 0, delivery_fee: 0, tax: 0, total: 0 };
  }
  // Free delivery on orders >= ₹199, small ₹19 fee otherwise; 5% GST
  const delivery_fee = subtotal >= 199 ? 0 : 19;
  const tax = Math.round(subtotal * 0.05);
  return {
    subtotal,
    delivery_fee,
    tax,
    total: subtotal + delivery_fee + tax,
  };
}

export class GuardrailError extends Error {
  public readonly code: string;
  public readonly details?: Record<string, unknown>;

  constructor(code: string, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = "GuardrailError";
    this.code = code;
    this.details = details;
  }
}
