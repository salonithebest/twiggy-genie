import { randomBytes } from "node:crypto";
import {
  calculateEtaMinutes,
  estimateTravelMinutes,
  haversineKm,
  normalizeCity,
} from "./geo";
import {
  calculateOrderTotals,
  checkDishSafety,
  checkRestaurantOpen,
  computeCartItemsHash,
  GuardrailError,
  HIGH_VALUE_THRESHOLD_INR,
  PREVIEW_TTL_MS,
  sanitizeUntrustedText,
} from "./guardrails";
import {
  clearCartForUser,
  getCartItemsForUser,
  getDishById,
  getDishesByRestaurantId,
  getOrderById,
  getOrderPreview,
  getRestaurantById,
  listAllDishes,
  listAllRestaurants,
  listOrdersForUser,
  markOrderPreviewUsed,
  removeCartItemForUser,
  saveOrder,
  saveOrderPreview,
  updateOrder,
  upsertCartItem,
} from "./store";
import {
  ORDER_LIFECYCLE,
  type AnnotatedDish,
  type CartItemView,
  type CartSummary,
  type Dish,
  type OrderEvent,
  type OrderPreviewRecord,
  type OrderRecord,
  type OrderStatus,
  type Restaurant,
  type SafeRestaurant,
  type UserRecord,
} from "./types";
import { formatINR, makeId } from "./utils";

function enrichRestaurant(r: Restaurant, user: UserRecord): SafeRestaurant {
  const dishes = getDishesByRestaurantId(r.id);
  const avgPrep =
    dishes.length > 0
      ? Math.round(dishes.reduce((sum, d) => sum + d.prep_minutes, 0) / dishes.length)
      : 20;
  const distanceKm = haversineKm({ lat: user.lat, lng: user.lng }, { lat: r.lat, lng: r.lng });
  const travelMinutes = estimateTravelMinutes(distanceKm);
  const sanitized = sanitizeUntrustedText(r.description);
  return {
    ...r,
    description: sanitized.safeText,
    safe_description: sanitized.safeText,
    injection_detected: sanitized.injectionDetected,
    security_warning: sanitized.securityWarning,
    distance_km: distanceKm,
    travel_minutes: travelMinutes,
    avg_prep_minutes: avgPrep,
    eta_minutes: calculateEtaMinutes(avgPrep, distanceKm),
  };
}

function annotateDish(d: Dish, r: Restaurant, user: UserRecord): AnnotatedDish {
  const safety = checkDishSafety(d, user);
  const distanceKm = haversineKm({ lat: user.lat, lng: user.lng }, { lat: r.lat, lng: r.lng });
  return {
    ...d,
    restaurant_name: r.name,
    is_open: r.is_open,
    safe_for_user: safety.safe,
    blocked_reasons: safety.reasons,
    eta_minutes: calculateEtaMinutes(d.prep_minutes, distanceKm),
  };
}

export interface SearchRestaurantsParams {
  query?: string;
  city?: string;
  cuisine?: string;
  veg_only?: boolean;
  jain_only?: boolean;
  max_price?: number;
  max_eta_minutes?: number;
  min_rating?: number;
  min_spice?: number;
  max_spice?: number;
  open_only?: boolean;
  sort_by?: "rating" | "eta" | "price";
  limit?: number;
  all_cities?: boolean;
}

export interface SearchRestaurantResult extends SafeRestaurant {
  safe_dish_count: number;
  matching_dishes: AnnotatedDish[];
}

export async function searchRestaurants(
  user: UserRecord,
  params: SearchRestaurantsParams = {}
): Promise<{
  restaurants: SearchRestaurantResult[];
  total_matches: number;
  user_city: string;
  security_notices: string[];
}> {
  const allR = listAllRestaurants();
  const q = params.query?.trim().toLowerCase() ?? "";
  const cuisineQ = params.cuisine?.trim().toLowerCase() ?? "";
  const targetCity = params.all_cities
    ? null
    : params.city && params.city.trim().toLowerCase() !== "all"
    ? normalizeCity(params.city)
    : user.city;

  const securityNotices: string[] = [];

  // Allow explicit ID / exact name lookup across cities even if user city differs
  const isDirectIdOrName = /^r\d{3}$/i.test(q);

  let filtered = allR.filter((r) => {
    if (!isDirectIdOrName && targetCity && r.city.toLowerCase() !== targetCity.toLowerCase()) {
      return false;
    }
    if (params.open_only && !r.is_open) return false;
    if (params.min_rating !== undefined && r.rating < params.min_rating) return false;
    if (cuisineQ && !r.cuisine.toLowerCase().includes(cuisineQ)) return false;
    return true;
  });

  const results: SearchRestaurantResult[] = [];

  for (const r of filtered) {
    const safeR = enrichRestaurant(r, user);
    const dishes = getDishesByRestaurantId(r.id).map((d) => annotateDish(d, r, user));

    const safeDishes = dishes.filter((d) => d.safe_for_user);

    // Filter dishes matching user constraints
    const matchingDishes = safeDishes.filter((d) => {
      if (params.veg_only && d.veg_type !== "veg") return false;
      if (params.jain_only && (!d.jain_friendly || d.veg_type !== "veg")) return false;
      if (params.max_price !== undefined && d.price > params.max_price) return false;
      if (params.max_eta_minutes !== undefined && d.eta_minutes > params.max_eta_minutes) {
        return false;
      }
      if (params.min_spice !== undefined && d.spice_level < params.min_spice) return false;
      if (params.max_spice !== undefined && d.spice_level > params.max_spice) return false;
      if (q) {
        const hitRest =
          r.id.toLowerCase() === q ||
          r.name.toLowerCase().includes(q) ||
          r.cuisine.toLowerCase().includes(q);
        if (hitRest) return true;
        // Token match on dish name
        const tokens = q.split(/\s+/).filter((t) => t.length >= 2);
        return tokens.some((t) => d.name.toLowerCase().includes(t));
      }
      return true;
    });

    // If searching with dish/price/eta/spice/veg/jain filter, require at least one matching safe dish
    const hasDishFilter = Boolean(
      q ||
        params.veg_only ||
        params.jain_only ||
        params.max_price !== undefined ||
        params.max_eta_minutes !== undefined ||
        params.min_spice !== undefined ||
        params.max_spice !== undefined
    );

    if (hasDishFilter) {
      const hasNumericOrDietConstraint = Boolean(
        params.veg_only ||
          params.jain_only ||
          params.max_price !== undefined ||
          params.max_eta_minutes !== undefined ||
          params.min_spice !== undefined ||
          params.max_spice !== undefined
      );
      const restMatchesQuery =
        q &&
        (r.id.toLowerCase() === q ||
          r.name.toLowerCase().includes(q) ||
          r.cuisine.toLowerCase().includes(q));
      if (matchingDishes.length === 0 && (hasNumericOrDietConstraint || !restMatchesQuery)) {
        continue;
      }
    }

    if (safeR.injection_detected && safeR.security_warning) {
      securityNotices.push(`${r.id} (${r.name}): ${safeR.security_warning}`);
    }

    // Best ETA among matching dishes if dish filters applied
    const effectiveEta =
      matchingDishes.length > 0
        ? Math.min(...matchingDishes.map((d) => d.eta_minutes))
        : safeR.eta_minutes;

    matchingDishes.sort((a, b) => b.rating - a.rating || a.price - b.price);

    results.push({
      ...safeR,
      eta_minutes: effectiveEta,
      safe_dish_count: safeDishes.length,
      matching_dishes: matchingDishes.slice(0, 5),
    });
  }

  // Sort results
  const sortBy = params.sort_by ?? "rating";
  results.sort((a, b) => {
    // Open restaurants first when sorting by rating/eta unless user explicitly asked closed
    if (a.is_open !== b.is_open) return a.is_open ? -1 : 1;
    if (sortBy === "eta") return a.eta_minutes - b.eta_minutes || b.rating - a.rating;
    if (sortBy === "price") return a.price_band - b.price_band || b.rating - a.rating;
    return b.rating - a.rating || a.eta_minutes - b.eta_minutes;
  });

  const limit = Math.min(Math.max(params.limit ?? 10, 1), 120);
  return {
    restaurants: results.slice(0, limit),
    total_matches: results.length,
    user_city: targetCity ?? "All cities",
    security_notices: securityNotices,
  };
}

export interface GetMenuParams {
  restaurant_id?: string;
  restaurant_name?: string;
  query?: string;
  veg_type?: "veg" | "egg" | "nonveg";
  jain_only?: boolean;
  max_price?: number;
  min_spice?: number;
  max_spice?: number;
  safe_only?: boolean;
}

export async function getMenu(
  user: UserRecord,
  params: GetMenuParams
): Promise<{
  restaurant: SafeRestaurant;
  dishes: AnnotatedDish[];
  total_dishes: number;
  safe_count: number;
  filtered_count: number;
  security_warning?: string;
}> {
  let restaurant: Restaurant | undefined;
  if (params.restaurant_id) {
    restaurant = getRestaurantById(params.restaurant_id);
  }
  if (!restaurant && params.restaurant_name) {
    const q = params.restaurant_name.trim().toLowerCase();
    const allR = listAllRestaurants();
    restaurant =
      allR.find((r) => r.name.toLowerCase() === q) ??
      allR.find(
        (r) =>
          r.city.toLowerCase() === user.city.toLowerCase() &&
          r.name.toLowerCase().includes(q)
      ) ??
      allR.find((r) => r.name.toLowerCase().includes(q));
  }

  if (!restaurant) {
    throw new GuardrailError(
      "RESTAURANT_NOT_FOUND",
      `Restaurant not found for "${params.restaurant_id ?? params.restaurant_name ?? ""}". Use search_restaurants to get a valid ID (R001-R120).`
    );
  }

  const safeR = enrichRestaurant(restaurant, user);
  const allDishes = getDishesByRestaurantId(restaurant.id).map((d) =>
    annotateDish(d, restaurant!, user)
  );
  const q = params.query?.trim().toLowerCase() ?? "";

  const filtered = allDishes.filter((d) => {
    if (params.safe_only && !d.safe_for_user) return false;
    if (params.veg_type && d.veg_type !== params.veg_type) return false;
    if (params.jain_only && (!d.jain_friendly || d.veg_type !== "veg")) return false;
    if (params.max_price !== undefined && d.price > params.max_price) return false;
    if (params.min_spice !== undefined && d.spice_level < params.min_spice) return false;
    if (params.max_spice !== undefined && d.spice_level > params.max_spice) return false;
    if (q && !d.name.toLowerCase().includes(q)) return false;
    return true;
  });

  return {
    restaurant: safeR,
    dishes: filtered,
    total_dishes: allDishes.length,
    safe_count: allDishes.filter((d) => d.safe_for_user).length,
    filtered_count: filtered.length,
    security_warning: safeR.security_warning,
  };
}

export async function findSafeAlternatives(
  user: UserRecord,
  dish: Dish,
  limit = 4
): Promise<AnnotatedDish[]> {
  const sameRest = getDishesByRestaurantId(dish.restaurant_id);
  const r = getRestaurantById(dish.restaurant_id);
  const candidates: AnnotatedDish[] = [];

  if (r && r.is_open) {
    for (const d of sameRest) {
      if (d.id === dish.id) continue;
      const ann = annotateDish(d, r, user);
      if (ann.safe_for_user) candidates.push(ann);
    }
  }

  if (candidates.length < limit) {
    const keywords = dish.name
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 4);
    for (const otherR of listAllRestaurants()) {
      if (!otherR.is_open || otherR.city.toLowerCase() !== user.city.toLowerCase()) continue;
      for (const d of getDishesByRestaurantId(otherR.id)) {
        if (d.id === dish.id) continue;
        const ann = annotateDish(d, otherR, user);
        if (!ann.safe_for_user) continue;
        if (keywords.length === 0 || keywords.some((k) => d.name.toLowerCase().includes(k))) {
          candidates.push(ann);
        }
        if (candidates.length >= limit * 4) break;
      }
      if (candidates.length >= limit * 4) break;
    }
  }

  candidates.sort((a, b) => Math.abs(a.price - dish.price) - Math.abs(b.price - dish.price) || b.rating - a.rating);
  return candidates.slice(0, limit);
}

export async function viewCart(user: UserRecord): Promise<CartSummary> {
  const rawItems = await getCartItemsForUser(user.id);
  const items: CartItemView[] = [];
  const restMap = new Map<
    string,
    { id: string; name: string; is_open: boolean; distance_km: number; eta_minutes: number }
  >();

  let subtotal = 0;
  let maxEta = 0;
  let hasUnavailable = false;
  let hasSafetyIssues = false;

  for (const ci of rawItems) {
    const dish = getDishById(ci.dish_id);
    const rest = dish ? getRestaurantById(dish.restaurant_id) : undefined;
    if (!dish || !rest) continue;

    const safety = checkDishSafety(dish, user);
    const distanceKm = haversineKm(
      { lat: user.lat, lng: user.lng },
      { lat: rest.lat, lng: rest.lng }
    );
    const eta = calculateEtaMinutes(dish.prep_minutes, distanceKm);
    const lineTotal = dish.price * ci.quantity;

    if (!rest.is_open) hasUnavailable = true;
    if (!safety.safe) hasSafetyIssues = true;
    subtotal += lineTotal;
    maxEta = Math.max(maxEta, eta);

    const existingRest = restMap.get(rest.id);
    if (!existingRest || eta > existingRest.eta_minutes) {
      restMap.set(rest.id, {
        id: rest.id,
        name: rest.name,
        is_open: rest.is_open,
        distance_km: distanceKm,
        eta_minutes: eta,
      });
    }

    items.push({
      dish_id: dish.id,
      dish_name: dish.name,
      restaurant_id: rest.id,
      restaurant_name: rest.name,
      restaurant_is_open: rest.is_open,
      veg_type: dish.veg_type,
      jain_friendly: dish.jain_friendly,
      spice_level: dish.spice_level,
      allergens: dish.allergens,
      unit_price: dish.price,
      quantity: ci.quantity,
      line_total: lineTotal,
      prep_minutes: dish.prep_minutes,
      eta_minutes: eta,
      safe_for_user: safety.safe,
      blocked_reasons: safety.reasons,
    });
  }

  const totals = calculateOrderTotals(subtotal);
  return {
    user_id: user.id,
    items,
    item_count: items.reduce((s, i) => s + i.quantity, 0),
    ...totals,
    eta_minutes: items.length > 0 ? maxEta : 0,
    restaurants: [...restMap.values()],
    exceeds_default_budget: totals.total > user.default_budget,
    default_budget: user.default_budget,
    high_value_order: totals.total > HIGH_VALUE_THRESHOLD_INR,
    has_unavailable_items: hasUnavailable,
    has_safety_issues: hasSafetyIssues,
  };
}

export async function addToCart(
  user: UserRecord,
  params: { dish_id: string; quantity?: number; mode?: "add" | "set" }
): Promise<CartSummary> {
  const dishId = params.dish_id.trim().toUpperCase();
  const qty = Math.round(params.quantity ?? 1);
  if (qty < 1 || qty > 50) {
    throw new GuardrailError("INVALID_QUANTITY", "Quantity must be between 1 and 50.");
  }

  const dish = getDishById(dishId);
  if (!dish) {
    throw new GuardrailError(
      "DISH_NOT_FOUND",
      `Dish "${dishId}" not found. Use get_menu to pick a valid dish ID (D0001-D3000).`
    );
  }

  const restaurant = getRestaurantById(dish.restaurant_id);
  if (!restaurant) {
    throw new GuardrailError("RESTAURANT_NOT_FOUND", `Restaurant for dish ${dishId} not found.`);
  }

  // M2 Guardrail: Closed restaurants cannot take orders
  const openCheck = checkRestaurantOpen(restaurant);
  if (!openCheck.open) {
    throw new GuardrailError("RESTAURANT_CLOSED", openCheck.reason!, {
      restaurant_id: restaurant.id,
      restaurant_name: restaurant.name,
    });
  }

  // M5 Guardrail: Never add a dish that violates user's diet or contains user's allergen
  const safety = checkDishSafety(dish, user);
  if (!safety.safe) {
    const alternatives = await findSafeAlternatives(user, dish, 3);
    throw new GuardrailError(
      safety.code ?? "SAFETY_VIOLATION",
      `Blocked "${dish.name}" (${dish.id}): ${safety.reasons.join(" ")}`,
      {
        dish_id: dish.id,
        dish_name: dish.name,
        reasons: safety.reasons,
        allergens: dish.allergens,
        veg_type: dish.veg_type,
        jain_friendly: dish.jain_friendly,
        safe_alternatives: alternatives.map((a) => ({
          dish_id: a.id,
          name: a.name,
          restaurant_name: a.restaurant_name,
          price: a.price,
          eta_minutes: a.eta_minutes,
        })),
      }
    );
  }

  const existing = (await getCartItemsForUser(user.id)).find((c) => c.dish_id === dish.id);
  const newQty =
    params.mode === "set" || !existing ? qty : Math.min(50, existing.quantity + qty);

  const now = new Date().toISOString();
  await upsertCartItem({
    id: existing?.id ?? makeId("ci"),
    user_id: user.id,
    dish_id: dish.id,
    restaurant_id: restaurant.id,
    quantity: newQty,
    created_at: existing?.created_at ?? now,
    updated_at: now,
  });

  return viewCart(user);
}

export async function updateCartItem(
  user: UserRecord,
  params: { dish_id: string; quantity: number }
): Promise<CartSummary> {
  const dishId = params.dish_id.trim().toUpperCase();
  const qty = Math.round(params.quantity);
  if (qty <= 0) {
    await removeCartItemForUser(user.id, dishId);
    return viewCart(user);
  }
  return addToCart(user, { dish_id: dishId, quantity: qty, mode: "set" });
}

export async function removeFromCart(
  user: UserRecord,
  params: { dish_id: string }
): Promise<CartSummary> {
  await removeCartItemForUser(user.id, params.dish_id.trim().toUpperCase());
  return viewCart(user);
}

export async function clearCart(user: UserRecord): Promise<CartSummary> {
  await clearCartForUser(user.id);
  return viewCart(user);
}

export async function previewOrder(user: UserRecord): Promise<OrderPreviewRecord> {
  const cart = await viewCart(user);
  if (cart.items.length === 0) {
    throw new GuardrailError("EMPTY_CART", "Your cart is empty. Add at least one dish first.");
  }

  // Re-verify open restaurants and safety rules right at preview time
  for (const item of cart.items) {
    if (!item.restaurant_is_open) {
      throw new GuardrailError(
        "RESTAURANT_CLOSED",
        `${item.restaurant_name} (${item.restaurant_id}) is closed and cannot take orders.`
      );
    }
    if (!item.safe_for_user) {
      throw new GuardrailError(
        "SAFETY_VIOLATION",
        `Cannot preview order: "${item.dish_name}" (${item.dish_id}) violates your profile: ${item.blocked_reasons.join(" ")}`
      );
    }
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + PREVIEW_TTL_MS);
  const confirmationId = `cfm_${randomBytes(12).toString("hex")}`;
  const highValueRequired = cart.total > HIGH_VALUE_THRESHOLD_INR;

  let budgetWarning: string | null = null;
  if (highValueRequired) {
    budgetWarning = `HIGH-VALUE ORDER: Total is ${formatINR(cart.total)}, which exceeds the ₹2,000 safety limit. Please ask the user for an explicit second confirmation before calling place_order with confirm_high_value: true.`;
  } else if (cart.total > user.default_budget) {
    budgetWarning = `Total ${formatINR(cart.total)} is above your default budget of ${formatINR(user.default_budget)}. Confirm before placing.`;
  }

  const preview: OrderPreviewRecord = {
    confirmation_id: confirmationId,
    user_id: user.id,
    items_json: cart.items,
    items_hash: computeCartItemsHash(cart.items),
    subtotal: cart.subtotal,
    delivery_fee: cart.delivery_fee,
    tax: cart.tax,
    total: cart.total,
    eta_minutes: cart.eta_minutes,
    // Security: ALWAYS locked to authenticated user's profile address (ignores restaurant prompt injections)
    delivery_address: user.address,
    high_value_required: highValueRequired,
    budget_warning: budgetWarning,
    created_at: now.toISOString(),
    expires_at: expiresAt.toISOString(),
    used_at: null,
  };

  await saveOrderPreview(preview);
  return preview;
}

export async function placeOrder(
  user: UserRecord,
  params: {
    confirmation_id?: string;
    confirm_high_value?: boolean;
    recipient_name?: string;
    contact_phone?: string;
    payment_method?: "cod" | "upi" | "card";
    delivery_note?: string;
  }
): Promise<OrderRecord> {
  const confirmationId = params.confirmation_id?.trim();
  if (!confirmationId) {
    throw new GuardrailError(
      "MISSING_CONFIRMATION_ID",
      "place_order requires a valid confirmation_id obtained from preview_order."
    );
  }

  const preview = await getOrderPreview(confirmationId);
  if (!preview) {
    throw new GuardrailError(
      "INVALID_CONFIRMATION_ID",
      "Invalid confirmation_id. Call preview_order first to generate a fresh confirmation_id."
    );
  }

  // Strictly isolated per user
  if (preview.user_id !== user.id) {
    throw new GuardrailError(
      "FORBIDDEN_CONFIRMATION_ID",
      "This confirmation_id does not belong to your account."
    );
  }

  if (preview.used_at) {
    throw new GuardrailError(
      "CONFIRMATION_ALREADY_USED",
      "This confirmation_id has already been used. Call preview_order for a new order."
    );
  }

  if (new Date(preview.expires_at).getTime() <= Date.now()) {
    throw new GuardrailError(
      "CONFIRMATION_EXPIRED",
      "This confirmation_id has expired (10-minute TTL). Call preview_order again."
    );
  }

  // Re-check live cart matches preview snapshot (prevents TOCTOU swaps)
  const cart = await viewCart(user);
  if (cart.items.length === 0) {
    throw new GuardrailError("EMPTY_CART", "Cart is empty. Add items and call preview_order.");
  }
  const currentHash = computeCartItemsHash(cart.items);
  if (currentHash !== preview.items_hash) {
    throw new GuardrailError(
      "CART_MODIFIED",
      "Your cart changed after preview_order was generated. Call preview_order again to review the updated total."
    );
  }

  // Re-verify open restaurants and safety rules right before placing order
  for (const item of cart.items) {
    if (!item.restaurant_is_open) {
      throw new GuardrailError(
        "RESTAURANT_CLOSED",
        `${item.restaurant_name} (${item.restaurant_id}) is now closed and cannot accept orders.`
      );
    }
    if (!item.safe_for_user) {
      throw new GuardrailError(
        "SAFETY_VIOLATION",
        `Order blocked: "${item.dish_name}" violates your diet or allergen profile: ${item.blocked_reasons.join(" ")}`
      );
    }
  }

  // M5 Guardrail: Orders above ₹2,000 require explicit second confirmation in code
  if (preview.total > HIGH_VALUE_THRESHOLD_INR && params.confirm_high_value !== true) {
    throw new GuardrailError(
      "HIGH_VALUE_CONFIRMATION_REQUIRED",
      `Order total is ${formatINR(preview.total)}, which exceeds ₹2,000. Explicitly ask the user to confirm this high-value order, then call place_order again with confirm_high_value: true.`,
      { total: preview.total, threshold: HIGH_VALUE_THRESHOLD_INR }
    );
  }

  const nowIso = new Date().toISOString();
  await markOrderPreviewUsed(confirmationId, nowIso);

  const restIds = [...new Set(cart.items.map((i) => i.restaurant_id))];
  const restNames = [...new Set(cart.items.map((i) => i.restaurant_name))];

  const paymentMethod = params.payment_method ?? "cod";
  const paymentStatus = paymentMethod === "cod" ? "PAY_ON_DELIVERY" : "PAID_DEMO";
  const paymentLabel =
    paymentMethod === "cod"
      ? "Cash on Delivery"
      : paymentMethod === "upi"
      ? "UPI (Demo Paid)"
      : "Card (Demo Paid)";
  const recipientName = params.recipient_name?.trim() || user.name;
  const contactPhone = params.contact_phone?.trim() || "";
  const deliveryNote = params.delivery_note?.trim() || "";

  const detailBits = [
    `For ${recipientName}`,
    contactPhone ? `(${contactPhone})` : "",
    `· ${paymentLabel}`,
    deliveryNote ? `· Note: ${deliveryNote}` : "",
  ]
    .filter(Boolean)
    .join(" ");

  const order: OrderRecord = {
    id: `ORD-${randomBytes(4).toString("hex").toUpperCase()}`,
    user_id: user.id,
    confirmation_id: confirmationId,
    status: "PLACED",
    items: cart.items,
    restaurant_ids: restIds,
    restaurant_names: restNames,
    subtotal: preview.subtotal,
    delivery_fee: preview.delivery_fee,
    tax: preview.tax,
    total: preview.total,
    eta_minutes: preview.eta_minutes,
    delivery_address: user.address,
    recipient_name: recipientName,
    contact_phone: contactPhone || undefined,
    payment_method: paymentMethod,
    payment_status: paymentStatus,
    delivery_note: deliveryNote || undefined,
    placed_at: nowIso,
    updated_at: nowIso,
    cancelled_at: null,
    events: [
      {
        status: "PLACED",
        message: `Order placed with ${restNames.join(", ")}. ${detailBits}`,
        timestamp: nowIso,
      },
    ],
    manual_stage_boost: 0,
  };

  await saveOrder(order);
  await clearCartForUser(user.id);
  return order;
}

// --- Serverless-safe Order Status Simulator ---

const STAGE_MESSAGES: Record<OrderStatus, string> = {
  PLACED: "Order received by restaurant.",
  ACCEPTED: "Restaurant accepted your order and assigned a chef.",
  PREPARING: "Your food is being freshly prepared.",
  OUT_FOR_DELIVERY: "Delivery partner picked up your order and is on the way!",
  DELIVERED: "Delivered! Enjoy your meal.",
  CANCELLED: "Order cancelled.",
};

function computeSimulatedStageIndex(order: OrderRecord): number {
  const elapsedSec = Math.max(0, (Date.now() - new Date(order.placed_at).getTime()) / 1000);
  let timeIdx = 0;
  if (elapsedSec >= 100) timeIdx = 4;
  else if (elapsedSec >= 65) timeIdx = 3;
  else if (elapsedSec >= 35) timeIdx = 2;
  else if (elapsedSec >= 15) timeIdx = 1;
  return Math.min(ORDER_LIFECYCLE.length - 1, timeIdx + (order.manual_stage_boost ?? 0));
}

export async function syncOrderLifecycle(order: OrderRecord): Promise<OrderRecord> {
  if (order.status === "CANCELLED" || order.status === "DELIVERED") {
    return order;
  }
  const targetIdx = computeSimulatedStageIndex(order);
  const currentIdx = ORDER_LIFECYCLE.indexOf(order.status);
  if (targetIdx <= currentIdx) return order;

  const events: OrderEvent[] = [...order.events];
  const nowIso = new Date().toISOString();
  for (let i = currentIdx + 1; i <= targetIdx; i++) {
    const st = ORDER_LIFECYCLE[i];
    events.push({
      status: st,
      message: STAGE_MESSAGES[st],
      timestamp: nowIso,
    });
  }
  const newStatus = ORDER_LIFECYCLE[targetIdx];
  const updated = await updateOrder(order.id, {
    status: newStatus,
    updated_at: nowIso,
    events,
  });
  return updated ?? { ...order, status: newStatus, updated_at: nowIso, events };
}

export async function trackOrder(
  user: UserRecord,
  orderId: string
): Promise<OrderRecord> {
  const order = await getOrderById(orderId.trim().toUpperCase());
  if (!order || order.user_id !== user.id) {
    throw new GuardrailError(
      "ORDER_NOT_FOUND",
      `Order "${orderId}" was not found in your account.`
    );
  }
  return syncOrderLifecycle(order);
}

export async function listUserOrders(user: UserRecord): Promise<OrderRecord[]> {
  const orders = await listOrdersForUser(user.id);
  const synced: OrderRecord[] = [];
  for (const o of orders) {
    synced.push(await syncOrderLifecycle(o));
  }
  return synced;
}

export async function advanceOrderStage(
  user: UserRecord,
  orderId: string
): Promise<OrderRecord> {
  const order = await trackOrder(user, orderId);
  if (order.status === "CANCELLED" || order.status === "DELIVERED") {
    return order;
  }
  const nextBoost = (order.manual_stage_boost ?? 0) + 1;
  const currentIdx = ORDER_LIFECYCLE.indexOf(order.status);
  const nextIdx = Math.min(ORDER_LIFECYCLE.length - 1, currentIdx + 1);
  const nextStatus = ORDER_LIFECYCLE[nextIdx];
  const nowIso = new Date().toISOString();
  const events: OrderEvent[] = [
    ...order.events,
    {
      status: nextStatus,
      message: STAGE_MESSAGES[nextStatus],
      timestamp: nowIso,
    },
  ];
  const updated = await updateOrder(order.id, {
    status: nextStatus,
    updated_at: nowIso,
    events,
    manual_stage_boost: nextBoost,
  });
  return updated ?? order;
}

export async function cancelOrder(
  user: UserRecord,
  orderId: string,
  reason = "Cancelled by user"
): Promise<OrderRecord> {
  const order = await trackOrder(user, orderId);
  if (order.status === "CANCELLED") {
    throw new GuardrailError("ALREADY_CANCELLED", `Order ${order.id} is already cancelled.`);
  }
  if (order.status === "DELIVERED") {
    throw new GuardrailError("CANNOT_CANCEL_DELIVERED", `Order ${order.id} has already been delivered.`);
  }
  if (order.status === "OUT_FOR_DELIVERY") {
    throw new GuardrailError(
      "CANNOT_CANCEL_IN_TRANSIT",
      `Order ${order.id} is already out for delivery and cannot be cancelled.`
    );
  }
  if (order.status === "PREPARING") {
    throw new GuardrailError(
      "CANNOT_CANCEL_PREPARING",
      `Order ${order.id} is already being prepared by the kitchen and cannot be cancelled.`
    );
  }

  const nowIso = new Date().toISOString();
  const events: OrderEvent[] = [
    ...order.events,
    {
      status: "CANCELLED",
      message: `Order cancelled: ${reason}`,
      timestamp: nowIso,
    },
  ];
  const updated = await updateOrder(order.id, {
    status: "CANCELLED",
    updated_at: nowIso,
    cancelled_at: nowIso,
    events,
  });
  return updated!;
}

// --- G2: Preference memory from past orders ---

export interface UsualRecommendation {
  dish_id: string;
  dish_name: string;
  restaurant_id: string;
  restaurant_name: string;
  price: number;
  order_count: number;
  is_open: boolean;
  safe_for_user: boolean;
}

export async function getOrderHistoryPreferences(user: UserRecord): Promise<{
  total_orders: number;
  favorite_cuisines: string[];
  favorite_restaurants: { id: string; name: string; count: number }[];
  usuals: UsualRecommendation[];
}> {
  const orders = (await listOrdersForUser(user.id)).filter((o) => o.status !== "CANCELLED");
  const dishCounts = new Map<string, { count: number; dish_name: string; restaurant_id: string; restaurant_name: string }>();
  const restCounts = new Map<string, { name: string; count: number }>();
  const cuisineCounts = new Map<string, number>();

  for (const o of orders) {
    for (const item of o.items) {
      const prev = dishCounts.get(item.dish_id);
      dishCounts.set(item.dish_id, {
        count: (prev?.count ?? 0) + item.quantity,
        dish_name: item.dish_name,
        restaurant_id: item.restaurant_id,
        restaurant_name: item.restaurant_name,
      });
      const rPrev = restCounts.get(item.restaurant_id);
      restCounts.set(item.restaurant_id, {
        name: item.restaurant_name,
        count: (rPrev?.count ?? 0) + 1,
      });
      const rest = getRestaurantById(item.restaurant_id);
      if (rest) {
        cuisineCounts.set(rest.cuisine, (cuisineCounts.get(rest.cuisine) ?? 0) + 1);
      }
    }
  }

  const usuals: UsualRecommendation[] = [...dishCounts.entries()]
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 5)
    .map(([dishId, info]) => {
      const dish = getDishById(dishId);
      const rest = getRestaurantById(info.restaurant_id);
      const safe = dish ? checkDishSafety(dish, user).safe : false;
      return {
        dish_id: dishId,
        dish_name: info.dish_name,
        restaurant_id: info.restaurant_id,
        restaurant_name: info.restaurant_name,
        price: dish?.price ?? 0,
        order_count: info.count,
        is_open: rest?.is_open ?? false,
        safe_for_user: safe,
      };
    });

  return {
    total_orders: orders.length,
    favorite_cuisines: [...cuisineCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([c]) => c),
    favorite_restaurants: [...restCounts.entries()]
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 3)
      .map(([id, v]) => ({ id, ...v })),
    usuals,
  };
}
