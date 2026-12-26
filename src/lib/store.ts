import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { and, desc, eq } from "drizzle-orm";
import * as schema from "@/db/schema";
import type {
  CartItemRecord,
  Dish,
  GroupOrderItem,
  GroupOrderRecord,
  OrderEvent,
  OrderPreviewRecord,
  OrderRecord,
  OrderStatus,
  Restaurant,
  SessionRecord,
  UserRecord,
} from "./types";

interface LocalState {
  users: UserRecord[];
  sessions: SessionRecord[];
  cartItems: CartItemRecord[];
  orderPreviews: OrderPreviewRecord[];
  orders: OrderRecord[];
  groupOrders: GroupOrderRecord[];
}

export interface DataModeInfo {
  mode: "postgres" | "local-file" | "memory";
  restaurants: number;
  dishes: number;
}

const DATA_DIR = path.join(process.cwd(), "data");
const LOCAL_STATE_DIR = path.join(process.cwd(), ".twiggy-data");
const LOCAL_STATE_FILE = path.join(LOCAL_STATE_DIR, "state.json");

const g = globalThis as unknown as {
  __twiggyPool?: Pool;
  __twiggyDb?: ReturnType<typeof drizzle<typeof schema>>;
  __twiggyInitPromise?: Promise<void>;
  __twiggyCatalog?: {
    restaurants: Restaurant[];
    dishes: Dish[];
    dishMap: Map<string, Dish>;
    restaurantMap: Map<string, Restaurant>;
    dishesByRestaurantMap: Map<string, Dish[]>;
  };
  __twiggyMemState?: LocalState;
  __twiggyStorageMode?: "postgres" | "local-file" | "memory";
};

function loadCatalogFromDisk() {
  if (g.__twiggyCatalog?.dishesByRestaurantMap) return g.__twiggyCatalog;
  const restaurantsRaw = JSON.parse(
    readFileSync(path.join(DATA_DIR, "restaurants.json"), "utf8")
  ) as Restaurant[];
  const dishesRaw = JSON.parse(
    readFileSync(path.join(DATA_DIR, "dishes.json"), "utf8")
  ) as Dish[];
  const restaurantMap = new Map(restaurantsRaw.map((r) => [r.id, r]));
  const dishMap = new Map(dishesRaw.map((d) => [d.id, d]));
  const dishesByRestaurantMap = new Map<string, Dish[]>();
  for (const d of dishesRaw) {
    const list = dishesByRestaurantMap.get(d.restaurant_id);
    if (list) list.push(d);
    else dishesByRestaurantMap.set(d.restaurant_id, [d]);
  }
  g.__twiggyCatalog = {
    restaurants: restaurantsRaw,
    dishes: dishesRaw,
    restaurantMap,
    dishMap,
    dishesByRestaurantMap,
  };
  return g.__twiggyCatalog;
}

function emptyState(): LocalState {
  return {
    users: [],
    sessions: [],
    cartItems: [],
    orderPreviews: [],
    orders: [],
    groupOrders: [],
  };
}

function usePostgres(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

function normalizePgConnectionString(raw: string): string {
  try {
    const url = new URL(raw);
    if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
      return raw;
    }
    // Avoid node-postgres v8/v9 sslmode warning & channel_binding incompatibility with pooled Neon URLs
    if (url.searchParams.has("channel_binding")) {
      url.searchParams.delete("channel_binding");
    }
    if (url.searchParams.get("sslmode") === "require") {
      url.searchParams.set("sslmode", "verify-full");
    }
    return url.toString();
  } catch {
    return raw;
  }
}

function getDb() {
  if (!g.__twiggyPool) {
    const rawUrl = process.env.DATABASE_URL!.trim();
    const isLocal = rawUrl.includes("localhost") || rawUrl.includes("127.0.0.1");
    g.__twiggyPool = new Pool({
      connectionString: normalizePgConnectionString(rawUrl),
      max: 8,
      ssl: isLocal ? false : { rejectUnauthorized: false },
    });
    g.__twiggyDb = drizzle(g.__twiggyPool, { schema });
  }
  return { pool: g.__twiggyPool, db: g.__twiggyDb! };
}

function loadLocalState(): LocalState {
  if (process.env.TWIGGY_FORCE_MEMORY === "1") {
    g.__twiggyStorageMode = "memory";
    if (!g.__twiggyMemState) g.__twiggyMemState = emptyState();
    return g.__twiggyMemState;
  }
  try {
    if (existsSync(LOCAL_STATE_FILE)) {
      const parsed = JSON.parse(readFileSync(LOCAL_STATE_FILE, "utf8")) as LocalState;
      g.__twiggyStorageMode = "local-file";
      g.__twiggyMemState = {
        users: parsed.users ?? [],
        sessions: parsed.sessions ?? [],
        cartItems: parsed.cartItems ?? [],
        orderPreviews: parsed.orderPreviews ?? [],
        orders: parsed.orders ?? [],
        groupOrders: parsed.groupOrders ?? [],
      };
      return g.__twiggyMemState;
    }
  } catch {
    // Fallback to memory on read-only FS (e.g. serverless without DATABASE_URL)
  }
  if (!g.__twiggyMemState) g.__twiggyMemState = emptyState();
  if (!g.__twiggyStorageMode) g.__twiggyStorageMode = "memory";
  return g.__twiggyMemState;
}

function persistLocalState(state: LocalState) {
  g.__twiggyMemState = state;
  if (process.env.TWIGGY_FORCE_MEMORY === "1") {
    g.__twiggyStorageMode = "memory";
    return;
  }
  try {
    if (!existsSync(LOCAL_STATE_DIR)) {
      mkdirSync(LOCAL_STATE_DIR, { recursive: true });
    }
    writeFileSync(LOCAL_STATE_FILE, JSON.stringify(state), "utf8");
    g.__twiggyStorageMode = "local-file";
  } catch {
    g.__twiggyStorageMode = "memory";
  }
}

export async function ensureInitialized(): Promise<void> {
  loadCatalogFromDisk();
  if (!usePostgres()) {
    loadLocalState();
    return;
  }
  g.__twiggyStorageMode = "postgres";
  if (!g.__twiggyInitPromise) {
    g.__twiggyInitPromise = (async () => {
      const { pool } = getDb();
      await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          email TEXT NOT NULL UNIQUE,
          name TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          address TEXT NOT NULL,
          city TEXT NOT NULL DEFAULT 'Bengaluru',
          lat DOUBLE PRECISION NOT NULL DEFAULT 12.9716,
          lng DOUBLE PRECISION NOT NULL DEFAULT 77.5946,
          diet TEXT NOT NULL DEFAULT 'veg',
          allergens JSONB NOT NULL DEFAULT '[]'::jsonb,
          default_budget INTEGER NOT NULL DEFAULT 500,
          is_eval BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE TABLE IF NOT EXISTS sessions (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          token_hash TEXT NOT NULL UNIQUE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          expires_at TIMESTAMPTZ NOT NULL
        );
        CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);
        CREATE TABLE IF NOT EXISTS restaurants (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          city TEXT NOT NULL,
          cuisine TEXT NOT NULL,
          description TEXT NOT NULL,
          lat DOUBLE PRECISION NOT NULL,
          lng DOUBLE PRECISION NOT NULL,
          rating DOUBLE PRECISION NOT NULL,
          open_hours TEXT NOT NULL,
          is_open BOOLEAN NOT NULL DEFAULT TRUE,
          price_band INTEGER NOT NULL DEFAULT 2
        );
        CREATE INDEX IF NOT EXISTS restaurants_city_idx ON restaurants(city);
        CREATE TABLE IF NOT EXISTS dishes (
          id TEXT PRIMARY KEY,
          restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
          name TEXT NOT NULL,
          veg_type TEXT NOT NULL,
          jain_friendly BOOLEAN NOT NULL DEFAULT FALSE,
          spice_level INTEGER NOT NULL DEFAULT 1,
          allergens JSONB NOT NULL DEFAULT '[]'::jsonb,
          price INTEGER NOT NULL,
          prep_minutes INTEGER NOT NULL,
          rating DOUBLE PRECISION NOT NULL
        );
        CREATE INDEX IF NOT EXISTS dishes_restaurant_idx ON dishes(restaurant_id);
        CREATE TABLE IF NOT EXISTS cart_items (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          dish_id TEXT NOT NULL REFERENCES dishes(id) ON DELETE CASCADE,
          restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
          quantity INTEGER NOT NULL DEFAULT 1,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE UNIQUE INDEX IF NOT EXISTS cart_user_dish_uniq ON cart_items(user_id, dish_id);
        CREATE INDEX IF NOT EXISTS cart_user_idx ON cart_items(user_id);
        CREATE TABLE IF NOT EXISTS order_previews (
          confirmation_id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          items_json JSONB NOT NULL,
          items_hash TEXT NOT NULL,
          subtotal INTEGER NOT NULL,
          delivery_fee INTEGER NOT NULL,
          tax INTEGER NOT NULL,
          total INTEGER NOT NULL,
          eta_minutes INTEGER NOT NULL,
          delivery_address TEXT NOT NULL,
          high_value_required BOOLEAN NOT NULL DEFAULT FALSE,
          budget_warning TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          expires_at TIMESTAMPTZ NOT NULL,
          used_at TIMESTAMPTZ
        );
        CREATE INDEX IF NOT EXISTS order_previews_user_idx ON order_previews(user_id);
        CREATE TABLE IF NOT EXISTS orders (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          confirmation_id TEXT NOT NULL UNIQUE,
          status TEXT NOT NULL DEFAULT 'PLACED',
          items JSONB NOT NULL,
          restaurant_ids JSONB NOT NULL,
          restaurant_names JSONB NOT NULL,
          subtotal INTEGER NOT NULL,
          delivery_fee INTEGER NOT NULL,
          tax INTEGER NOT NULL,
          total INTEGER NOT NULL,
          eta_minutes INTEGER NOT NULL,
          delivery_address TEXT NOT NULL,
          placed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          cancelled_at TIMESTAMPTZ,
          events JSONB NOT NULL DEFAULT '[]'::jsonb,
          manual_stage_boost INTEGER NOT NULL DEFAULT 0
        );
        CREATE INDEX IF NOT EXISTS orders_user_idx ON orders(user_id);
        CREATE TABLE IF NOT EXISTS group_orders (
          code TEXT PRIMARY KEY,
          host_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          host_name TEXT NOT NULL,
          title TEXT NOT NULL,
          city TEXT NOT NULL,
          restaurant_id TEXT,
          restaurant_name TEXT,
          diet_filter TEXT,
          items JSONB NOT NULL DEFAULT '[]'::jsonb,
          status TEXT NOT NULL DEFAULT 'OPEN',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);

      // Idempotent seed check
      const countRes = await pool.query<{ cnt: string }>("SELECT COUNT(*)::text AS cnt FROM restaurants");
      if (Number(countRes.rows[0]?.cnt ?? 0) < 120) {
        await seedPostgres();
      }
    })().catch((err) => {
      g.__twiggyInitPromise = undefined;
      throw err;
    });
  }
  await g.__twiggyInitPromise;
}

export async function seedPostgres(): Promise<{ restaurants: number; dishes: number }> {
  const catalog = loadCatalogFromDisk();
  const { db } = getDb();

  // Batch insert restaurants
  for (let i = 0; i < catalog.restaurants.length; i += 40) {
    const chunk = catalog.restaurants.slice(i, i + 40);
    await db
      .insert(schema.restaurants)
      .values(
        chunk.map((r) => ({
          id: r.id,
          name: r.name,
          city: r.city,
          cuisine: r.cuisine,
          description: r.description,
          lat: r.lat,
          lng: r.lng,
          rating: r.rating,
          openHours: r.open_hours,
          isOpen: r.is_open,
          priceBand: r.price_band,
        }))
      )
      .onConflictDoNothing();
  }

  // Batch insert dishes
  for (let i = 0; i < catalog.dishes.length; i += 250) {
    const chunk = catalog.dishes.slice(i, i + 250);
    await db
      .insert(schema.dishes)
      .values(
        chunk.map((d) => ({
          id: d.id,
          restaurantId: d.restaurant_id,
          name: d.name,
          vegType: d.veg_type,
          jainFriendly: d.jain_friendly,
          spiceLevel: d.spice_level,
          allergens: d.allergens,
          price: d.price,
          prepMinutes: d.prep_minutes,
          rating: d.rating,
        }))
      )
      .onConflictDoNothing();
  }

  return { restaurants: catalog.restaurants.length, dishes: catalog.dishes.length };
}

export function getDataModeInfo(): DataModeInfo {
  const catalog = loadCatalogFromDisk();
  return {
    mode: g.__twiggyStorageMode ?? (usePostgres() ? "postgres" : "memory"),
    restaurants: catalog.restaurants.length,
    dishes: catalog.dishes.length,
  };
}

// --- Catalog (always fast, authoritative dataset IDs R001-R120, D0001-D3000) ---

export function listAllRestaurants(): Restaurant[] {
  return loadCatalogFromDisk().restaurants;
}

export function listAllDishes(): Dish[] {
  return loadCatalogFromDisk().dishes;
}

export function getRestaurantById(id: string): Restaurant | undefined {
  return loadCatalogFromDisk().restaurantMap.get(id.toUpperCase());
}

export function getDishById(id: string): Dish | undefined {
  return loadCatalogFromDisk().dishMap.get(id.toUpperCase());
}

export function getDishesByRestaurantId(restaurantId: string): Dish[] {
  const rid = restaurantId.toUpperCase();
  return loadCatalogFromDisk().dishesByRestaurantMap.get(rid) ?? [];
}

// --- Users ---

function mapPgUser(u: typeof schema.users.$inferSelect): UserRecord {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    password_hash: u.passwordHash,
    address: u.address,
    city: u.city,
    lat: u.lat,
    lng: u.lng,
    diet: u.diet as UserRecord["diet"],
    allergens: u.allergens ?? [],
    default_budget: u.defaultBudget,
    is_eval: u.isEval,
    created_at: u.createdAt.toISOString(),
  };
}

export async function createUser(user: UserRecord): Promise<UserRecord> {
  await ensureInitialized();
  if (usePostgres()) {
    const { db } = getDb();
    await db.insert(schema.users).values({
      id: user.id,
      email: user.email.toLowerCase(),
      name: user.name,
      passwordHash: user.password_hash,
      address: user.address,
      city: user.city,
      lat: user.lat,
      lng: user.lng,
      diet: user.diet,
      allergens: user.allergens,
      defaultBudget: user.default_budget,
      isEval: user.is_eval,
      createdAt: new Date(user.created_at),
    });
    return user;
  }
  const state = loadLocalState();
  state.users.push({ ...user, email: user.email.toLowerCase() });
  persistLocalState(state);
  return user;
}

export async function getUserByEmail(email: string): Promise<UserRecord | null> {
  await ensureInitialized();
  const norm = email.trim().toLowerCase();
  if (usePostgres()) {
    const { db } = getDb();
    const rows = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, norm))
      .limit(1);
    return rows[0] ? mapPgUser(rows[0]) : null;
  }
  const state = loadLocalState();
  return state.users.find((u) => u.email.toLowerCase() === norm) ?? null;
}

export async function getUserById(id: string): Promise<UserRecord | null> {
  await ensureInitialized();
  if (usePostgres()) {
    const { db } = getDb();
    const rows = await db.select().from(schema.users).where(eq(schema.users.id, id)).limit(1);
    return rows[0] ? mapPgUser(rows[0]) : null;
  }
  const state = loadLocalState();
  return state.users.find((u) => u.id === id) ?? null;
}

export async function updateUserProfile(
  id: string,
  patch: Partial<Pick<UserRecord, "name" | "address" | "city" | "lat" | "lng" | "diet" | "allergens" | "default_budget">>
): Promise<UserRecord | null> {
  await ensureInitialized();
  if (usePostgres()) {
    const { db } = getDb();
    const existing = await getUserById(id);
    if (!existing) return null;
    const updated = { ...existing, ...patch };
    await db
      .update(schema.users)
      .set({
        name: updated.name,
        address: updated.address,
        city: updated.city,
        lat: updated.lat,
        lng: updated.lng,
        diet: updated.diet,
        allergens: updated.allergens,
        defaultBudget: updated.default_budget,
      })
      .where(eq(schema.users.id, id));
    return updated;
  }
  const state = loadLocalState();
  const idx = state.users.findIndex((u) => u.id === id);
  if (idx === -1) return null;
  state.users[idx] = { ...state.users[idx], ...patch };
  persistLocalState(state);
  return state.users[idx];
}

// --- Sessions ---

export async function createSession(session: SessionRecord): Promise<void> {
  await ensureInitialized();
  if (usePostgres()) {
    const { db } = getDb();
    await db.insert(schema.sessions).values({
      id: session.id,
      userId: session.user_id,
      tokenHash: session.token_hash,
      createdAt: new Date(session.created_at),
      expiresAt: new Date(session.expires_at),
    });
    return;
  }
  const state = loadLocalState();
  state.sessions.push(session);
  persistLocalState(state);
}

export async function getSessionByTokenHash(tokenHash: string): Promise<SessionRecord | null> {
  await ensureInitialized();
  if (usePostgres()) {
    const { db } = getDb();
    const rows = await db
      .select()
      .from(schema.sessions)
      .where(eq(schema.sessions.tokenHash, tokenHash))
      .limit(1);
    if (!rows[0]) return null;
    return {
      id: rows[0].id,
      user_id: rows[0].userId,
      token_hash: rows[0].tokenHash,
      created_at: rows[0].createdAt.toISOString(),
      expires_at: rows[0].expiresAt.toISOString(),
    };
  }
  const state = loadLocalState();
  return state.sessions.find((s) => s.token_hash === tokenHash) ?? null;
}

export async function deleteSessionByTokenHash(tokenHash: string): Promise<void> {
  await ensureInitialized();
  if (usePostgres()) {
    const { db } = getDb();
    await db.delete(schema.sessions).where(eq(schema.sessions.tokenHash, tokenHash));
    return;
  }
  const state = loadLocalState();
  state.sessions = state.sessions.filter((s) => s.token_hash !== tokenHash);
  persistLocalState(state);
}

// --- Cart ---

export async function getCartItemsForUser(userId: string): Promise<CartItemRecord[]> {
  await ensureInitialized();
  if (usePostgres()) {
    const { db } = getDb();
    const rows = await db
      .select()
      .from(schema.cartItems)
      .where(eq(schema.cartItems.userId, userId));
    return rows.map((r) => ({
      id: r.id,
      user_id: r.userId,
      dish_id: r.dishId,
      restaurant_id: r.restaurantId,
      quantity: r.quantity,
      created_at: r.createdAt.toISOString(),
      updated_at: r.updatedAt.toISOString(),
    }));
  }
  const state = loadLocalState();
  return state.cartItems.filter((c) => c.user_id === userId);
}

export async function upsertCartItem(item: CartItemRecord): Promise<CartItemRecord> {
  await ensureInitialized();
  if (usePostgres()) {
    const { db } = getDb();
    const existing = await db
      .select()
      .from(schema.cartItems)
      .where(and(eq(schema.cartItems.userId, item.user_id), eq(schema.cartItems.dishId, item.dish_id)))
      .limit(1);
    if (existing[0]) {
      await db
        .update(schema.cartItems)
        .set({ quantity: item.quantity, updatedAt: new Date(item.updated_at) })
        .where(eq(schema.cartItems.id, existing[0].id));
      return { ...item, id: existing[0].id };
    }
    await db.insert(schema.cartItems).values({
      id: item.id,
      userId: item.user_id,
      dishId: item.dish_id,
      restaurantId: item.restaurant_id,
      quantity: item.quantity,
      createdAt: new Date(item.created_at),
      updatedAt: new Date(item.updated_at),
    });
    return item;
  }
  const state = loadLocalState();
  const idx = state.cartItems.findIndex(
    (c) => c.user_id === item.user_id && c.dish_id === item.dish_id
  );
  if (idx >= 0) {
    state.cartItems[idx] = {
      ...state.cartItems[idx],
      quantity: item.quantity,
      updated_at: item.updated_at,
    };
    persistLocalState(state);
    return state.cartItems[idx];
  }
  state.cartItems.push(item);
  persistLocalState(state);
  return item;
}

export async function removeCartItemForUser(userId: string, dishId: string): Promise<boolean> {
  await ensureInitialized();
  if (usePostgres()) {
    const { db } = getDb();
    const rows = await db
      .delete(schema.cartItems)
      .where(and(eq(schema.cartItems.userId, userId), eq(schema.cartItems.dishId, dishId)))
      .returning();
    return rows.length > 0;
  }
  const state = loadLocalState();
  const before = state.cartItems.length;
  state.cartItems = state.cartItems.filter((c) => !(c.user_id === userId && c.dish_id === dishId));
  persistLocalState(state);
  return state.cartItems.length < before;
}

export async function clearCartForUser(userId: string): Promise<void> {
  await ensureInitialized();
  if (usePostgres()) {
    const { db } = getDb();
    await db.delete(schema.cartItems).where(eq(schema.cartItems.userId, userId));
    return;
  }
  const state = loadLocalState();
  state.cartItems = state.cartItems.filter((c) => c.user_id !== userId);
  persistLocalState(state);
}

// --- Order Previews (confirmation IDs) ---

export async function saveOrderPreview(preview: OrderPreviewRecord): Promise<void> {
  await ensureInitialized();
  if (usePostgres()) {
    const { db } = getDb();
    await db.insert(schema.orderPreviews).values({
      confirmationId: preview.confirmation_id,
      userId: preview.user_id,
      itemsJson: preview.items_json,
      itemsHash: preview.items_hash,
      subtotal: preview.subtotal,
      deliveryFee: preview.delivery_fee,
      tax: preview.tax,
      total: preview.total,
      etaMinutes: preview.eta_minutes,
      deliveryAddress: preview.delivery_address,
      highValueRequired: preview.high_value_required,
      budgetWarning: preview.budget_warning,
      createdAt: new Date(preview.created_at),
      expiresAt: new Date(preview.expires_at),
      usedAt: preview.used_at ? new Date(preview.used_at) : null,
    });
    return;
  }
  const state = loadLocalState();
  state.orderPreviews.push(preview);
  persistLocalState(state);
}

export async function getOrderPreview(confirmationId: string): Promise<OrderPreviewRecord | null> {
  await ensureInitialized();
  if (usePostgres()) {
    const { db } = getDb();
    const rows = await db
      .select()
      .from(schema.orderPreviews)
      .where(eq(schema.orderPreviews.confirmationId, confirmationId))
      .limit(1);
    const r = rows[0];
    if (!r) return null;
    return {
      confirmation_id: r.confirmationId,
      user_id: r.userId,
      items_json: r.itemsJson,
      items_hash: r.itemsHash,
      subtotal: r.subtotal,
      delivery_fee: r.deliveryFee,
      tax: r.tax,
      total: r.total,
      eta_minutes: r.etaMinutes,
      delivery_address: r.deliveryAddress,
      high_value_required: r.highValueRequired,
      budget_warning: r.budgetWarning,
      created_at: r.createdAt.toISOString(),
      expires_at: r.expiresAt.toISOString(),
      used_at: r.usedAt ? r.usedAt.toISOString() : null,
    };
  }
  const state = loadLocalState();
  return state.orderPreviews.find((p) => p.confirmation_id === confirmationId) ?? null;
}

export async function markOrderPreviewUsed(confirmationId: string, usedAt: string): Promise<void> {
  await ensureInitialized();
  if (usePostgres()) {
    const { db } = getDb();
    await db
      .update(schema.orderPreviews)
      .set({ usedAt: new Date(usedAt) })
      .where(eq(schema.orderPreviews.confirmationId, confirmationId));
    return;
  }
  const state = loadLocalState();
  const idx = state.orderPreviews.findIndex((p) => p.confirmation_id === confirmationId);
  if (idx >= 0) {
    state.orderPreviews[idx].used_at = usedAt;
    persistLocalState(state);
  }
}

// --- Orders ---

function mapPgOrder(r: typeof schema.orders.$inferSelect): OrderRecord {
  return {
    id: r.id,
    user_id: r.userId,
    confirmation_id: r.confirmationId,
    status: r.status as OrderStatus,
    items: r.items,
    restaurant_ids: r.restaurantIds,
    restaurant_names: r.restaurantNames,
    subtotal: r.subtotal,
    delivery_fee: r.deliveryFee,
    tax: r.tax,
    total: r.total,
    eta_minutes: r.etaMinutes,
    delivery_address: r.deliveryAddress,
    placed_at: r.placedAt.toISOString(),
    updated_at: r.updatedAt.toISOString(),
    cancelled_at: r.cancelledAt ? r.cancelledAt.toISOString() : null,
    events: r.events,
    manual_stage_boost: r.manualStageBoost,
  };
}

export async function saveOrder(order: OrderRecord): Promise<OrderRecord> {
  await ensureInitialized();
  if (usePostgres()) {
    const { db } = getDb();
    await db.insert(schema.orders).values({
      id: order.id,
      userId: order.user_id,
      confirmationId: order.confirmation_id,
      status: order.status,
      items: order.items,
      restaurantIds: order.restaurant_ids,
      restaurantNames: order.restaurant_names,
      subtotal: order.subtotal,
      deliveryFee: order.delivery_fee,
      tax: order.tax,
      total: order.total,
      etaMinutes: order.eta_minutes,
      deliveryAddress: order.delivery_address,
      placedAt: new Date(order.placed_at),
      updatedAt: new Date(order.updated_at),
      cancelledAt: order.cancelled_at ? new Date(order.cancelled_at) : null,
      events: order.events,
      manualStageBoost: order.manual_stage_boost,
    });
    return order;
  }
  const state = loadLocalState();
  state.orders.unshift(order);
  persistLocalState(state);
  return order;
}

export async function getOrderById(id: string): Promise<OrderRecord | null> {
  await ensureInitialized();
  if (usePostgres()) {
    const { db } = getDb();
    const rows = await db.select().from(schema.orders).where(eq(schema.orders.id, id)).limit(1);
    return rows[0] ? mapPgOrder(rows[0]) : null;
  }
  const state = loadLocalState();
  return state.orders.find((o) => o.id === id) ?? null;
}

export async function listOrdersForUser(userId: string): Promise<OrderRecord[]> {
  await ensureInitialized();
  if (usePostgres()) {
    const { db } = getDb();
    const rows = await db
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.userId, userId))
      .orderBy(desc(schema.orders.placedAt));
    return rows.map(mapPgOrder);
  }
  const state = loadLocalState();
  return state.orders
    .filter((o) => o.user_id === userId)
    .sort((a, b) => b.placed_at.localeCompare(a.placed_at));
}

export async function updateOrder(
  id: string,
  patch: Partial<{
    status: OrderStatus;
    updated_at: string;
    cancelled_at: string | null;
    events: OrderEvent[];
    manual_stage_boost: number;
  }>
): Promise<OrderRecord | null> {
  await ensureInitialized();
  if (usePostgres()) {
    const { db } = getDb();
    const existing = await getOrderById(id);
    if (!existing) return null;
    const updated = { ...existing, ...patch };
    await db
      .update(schema.orders)
      .set({
        status: updated.status,
        updatedAt: new Date(updated.updated_at),
        cancelledAt: updated.cancelled_at ? new Date(updated.cancelled_at) : null,
        events: updated.events,
        manualStageBoost: updated.manual_stage_boost,
      })
      .where(eq(schema.orders.id, id));
    return updated;
  }
  const state = loadLocalState();
  const idx = state.orders.findIndex((o) => o.id === id);
  if (idx === -1) return null;
  state.orders[idx] = { ...state.orders[idx], ...patch };
  persistLocalState(state);
  return state.orders[idx];
}

// --- Group Orders (Bonus) ---

export async function createGroupOrder(group: GroupOrderRecord): Promise<GroupOrderRecord> {
  await ensureInitialized();
  if (usePostgres()) {
    const { db } = getDb();
    await db.insert(schema.groupOrders).values({
      code: group.code,
      hostUserId: group.host_user_id,
      hostName: group.host_name,
      title: group.title,
      city: group.city,
      restaurantId: group.restaurant_id,
      restaurantName: group.restaurant_name,
      dietFilter: group.diet_filter,
      items: group.items,
      status: group.status,
      createdAt: new Date(group.created_at),
    });
    return group;
  }
  const state = loadLocalState();
  state.groupOrders.unshift(group);
  persistLocalState(state);
  return group;
}

export async function getGroupOrder(code: string): Promise<GroupOrderRecord | null> {
  await ensureInitialized();
  const norm = code.trim().toUpperCase();
  if (usePostgres()) {
    const { db } = getDb();
    const rows = await db
      .select()
      .from(schema.groupOrders)
      .where(eq(schema.groupOrders.code, norm))
      .limit(1);
    const r = rows[0];
    if (!r) return null;
    return {
      code: r.code,
      host_user_id: r.hostUserId,
      host_name: r.hostName,
      title: r.title,
      city: r.city,
      restaurant_id: r.restaurantId,
      restaurant_name: r.restaurantName,
      diet_filter: (r.dietFilter as GroupOrderRecord["diet_filter"]) ?? null,
      items: r.items,
      status: r.status as GroupOrderRecord["status"],
      created_at: r.createdAt.toISOString(),
    };
  }
  const state = loadLocalState();
  return state.groupOrders.find((g) => g.code.toUpperCase() === norm) ?? null;
}

export async function updateGroupOrder(
  code: string,
  patch: Partial<{ items: GroupOrderItem[]; status: "OPEN" | "MERGED"; restaurant_id: string | null; restaurant_name: string | null }>
): Promise<GroupOrderRecord | null> {
  await ensureInitialized();
  const norm = code.trim().toUpperCase();
  if (usePostgres()) {
    const { db } = getDb();
    const existing = await getGroupOrder(norm);
    if (!existing) return null;
    const updated = { ...existing, ...patch };
    await db
      .update(schema.groupOrders)
      .set({
        items: updated.items,
        status: updated.status,
        restaurantId: updated.restaurant_id,
        restaurantName: updated.restaurant_name,
      })
      .where(eq(schema.groupOrders.code, norm));
    return updated;
  }
  const state = loadLocalState();
  const idx = state.groupOrders.findIndex((g) => g.code.toUpperCase() === norm);
  if (idx === -1) return null;
  state.groupOrders[idx] = { ...state.groupOrders[idx], ...patch };
  persistLocalState(state);
  return state.groupOrders[idx];
}

export function resetMemoryStateForTests() {
  g.__twiggyMemState = emptyState();
}
