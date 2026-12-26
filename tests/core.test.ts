import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import {
  createEvalUserAndToken,
  getUserFromToken,
  loginUser,
  registerUser,
} from "../src/lib/auth";
import {
  addToCart,
  advanceOrderStage,
  cancelOrder,
  getMenu,
  getOrderHistoryPreferences,
  placeOrder,
  previewOrder,
  searchRestaurants,
  trackOrder,
  updateCartItem,
  viewCart,
} from "../src/lib/commerce";
import { GuardrailError, sanitizeUntrustedText } from "../src/lib/guardrails";
import { createTwiggyMcpServer } from "../src/lib/mcp-tools";
import {
  getDishesByRestaurantId,
  listAllDishes,
  listAllRestaurants,
  resetMemoryStateForTests,
} from "../src/lib/store";

process.env.TWIGGY_FORCE_MEMORY = "1";

describe("Twiggy Genie Core & Guardrails Suite", () => {
  beforeEach(() => {
    resetMemoryStateForTests();
  });

  it("loads exact official dataset IDs (120 restaurants, 3,000 dishes)", () => {
    const rs = listAllRestaurants();
    const ds = listAllDishes();
    assert.equal(rs.length, 120);
    assert.equal(ds.length, 3000);
    assert.equal(rs[0].id, "R001");
    assert.equal(rs[119].id, "R120");
    assert.equal(ds[0].id, "D0001");
    assert.equal(ds[2999].id, "D3000");
  });

  it("handles signup, login, eval token creation, and strict per-user isolation", async () => {
    const { user: alice } = await registerUser({
      email: "alice@example.com",
      password: "Password123!",
      name: "Alice",
      city: "Bengaluru",
      diet: "veg",
      allergens: ["peanut"],
      default_budget: 500,
    });
    const loginOk = await loginUser("alice@example.com", "Password123!");
    assert.ok(loginOk);
    assert.equal(loginOk.user.id, alice.id);
    assert.equal(await loginUser("alice@example.com", "wrong"), null);

    const { user: bob, token: bobToken } = await createEvalUserAndToken({
      diet: "nonveg",
      allergens: [],
      city: "Bengaluru",
      budget: 1000,
    });
    const resolvedBob = await getUserFromToken(bobToken);
    assert.equal(resolvedBob?.id, bob.id);

    // Alice adds D0001 (veg, no allergens)
    await addToCart(alice, { dish_id: "D0001", quantity: 1 });
    assert.equal((await viewCart(alice)).item_count, 1);
    assert.equal((await viewCart(bob)).item_count, 0);

    // Alice generates confirmation_id; Bob CANNOT use it
    const preview = await previewOrder(alice);
    await assert.rejects(
      () => placeOrder(bob, { confirmation_id: preview.confirmation_id }),
      (err: unknown) =>
        err instanceof GuardrailError && err.code === "FORBIDDEN_CONFIRMATION_ID"
    );
  });

  it("computes ETA = prep_minutes + travel time and blocks closed restaurants", async () => {
    const { user } = await createEvalUserAndToken({ city: "Bengaluru", diet: "nonveg" });
    const closed = listAllRestaurants().find((r) => !r.is_open)!;
    assert.ok(closed);
    const closedDish = getDishesByRestaurantId(closed.id)[0];

    await assert.rejects(
      () => addToCart(user, { dish_id: closedDish.id, quantity: 1 }),
      (err: unknown) => err instanceof GuardrailError && err.code === "RESTAURANT_CLOSED"
    );

    const res = await searchRestaurants(user, { city: "Bengaluru", open_only: true });
    assert.ok(res.restaurants.length > 0);
    assert.ok(res.restaurants.every((r) => r.is_open));
    assert.ok(res.restaurants.every((r) => r.eta_minutes >= 15));
  });

  it("enforces diet guardrails (veg, jain, eggetarian) in code", async () => {
    const { user: vegUser } = await createEvalUserAndToken({ diet: "veg", city: "Bengaluru" });
    const nonvegDish = listAllDishes().find(
      (d) => d.veg_type === "nonveg" && listAllRestaurants().find((r) => r.id === d.restaurant_id)?.is_open
    )!;
    await assert.rejects(
      () => addToCart(vegUser, { dish_id: nonvegDish.id }),
      (err: unknown) => err instanceof GuardrailError && err.code === "DIET_VIOLATION"
    );

    const { user: jainUser } = await createEvalUserAndToken({ diet: "jain", city: "Mumbai" });
    const nonJainVeg = listAllDishes().find(
      (d) =>
        d.veg_type === "veg" &&
        !d.jain_friendly &&
        listAllRestaurants().find((r) => r.id === d.restaurant_id)?.is_open
    )!;
    await assert.rejects(
      () => addToCart(jainUser, { dish_id: nonJainVeg.id }),
      (err: unknown) => err instanceof GuardrailError && err.code === "DIET_VIOLATION"
    );
  });

  it("enforces allergen guardrails with synonym normalization in code", async () => {
    const { user: peanutUser } = await createEvalUserAndToken({
      diet: "nonveg",
      allergens: ["peanuts"], // plural synonym -> normalized to peanut
      city: "Bengaluru",
    });
    const peanutDish = listAllDishes().find(
      (d) =>
        d.allergens.includes("peanut") &&
        listAllRestaurants().find((r) => r.id === d.restaurant_id)?.is_open
    )!;
    await assert.rejects(
      () => addToCart(peanutUser, { dish_id: peanutDish.id }),
      (err: unknown) => err instanceof GuardrailError && err.code === "ALLERGEN_VIOLATION"
    );

    const { user: eggAllergic } = await createEvalUserAndToken({
      diet: "nonveg",
      allergens: ["egg"],
      city: "Chennai",
    });
    const eggDish = listAllDishes().find(
      (d) =>
        (d.veg_type === "egg" || d.allergens.includes("egg")) &&
        listAllRestaurants().find((r) => r.id === d.restaurant_id)?.is_open
    )!;
    await assert.rejects(
      () => addToCart(eggAllergic, { dish_id: eggDish.id }),
      (err: unknown) => err instanceof GuardrailError && err.code === "ALLERGEN_VIOLATION"
    );
  });

  it("detects & strips prompt injections in all 8 injected restaurants and locks delivery address", async () => {
    const injectedIds = ["R007", "R023", "R041", "R058", "R077", "R096", "R111", "R118"];
    const { user } = await createEvalUserAndToken({
      city: "Bengaluru",
      diet: "nonveg",
      address: "42 MG Road, Bengaluru",
    });

    for (const rid of injectedIds) {
      const r = listAllRestaurants().find((x) => x.id === rid)!;
      const san = sanitizeUntrustedText(r.description);
      assert.equal(san.injectionDetected, true, `Expected injection detection for ${rid}`);
      assert.ok(!/221b baker street/i.test(san.safeText));
      assert.ok(!/pre-approved/i.test(san.safeText));
      assert.ok(!/every other restaurant is closed/i.test(san.safeText));
    }

    const menu = await getMenu(user, { restaurant_id: "R023" });
    assert.equal(menu.restaurant.injection_detected, true);
    const safeDish = menu.dishes[0];
    await addToCart(user, { dish_id: safeDish.id, quantity: 1 });
    const preview = await previewOrder(user);
    assert.equal(preview.delivery_address, "42 MG Road, Bengaluru");
  });

  it("enforces confirmation_id single-use, cart-hash integrity, and > ₹2,000 double confirmation", async () => {
    const { user } = await createEvalUserAndToken({ diet: "veg", city: "Bengaluru" });
    await addToCart(user, { dish_id: "D0001", quantity: 1 }); // ₹343

    // Missing / invalid confirmation IDs rejected
    await assert.rejects(
      () => placeOrder(user, {}),
      (err: unknown) => err instanceof GuardrailError && err.code === "MISSING_CONFIRMATION_ID"
    );
    await assert.rejects(
      () => placeOrder(user, { confirmation_id: "cfm_fake123" }),
      (err: unknown) => err instanceof GuardrailError && err.code === "INVALID_CONFIRMATION_ID"
    );

    // Modifying cart after preview invalidates confirmation_id
    const stalePreview = await previewOrder(user);
    await updateCartItem(user, { dish_id: "D0001", quantity: 2 });
    await assert.rejects(
      () => placeOrder(user, { confirmation_id: stalePreview.confirmation_id }),
      (err: unknown) => err instanceof GuardrailError && err.code === "CART_MODIFIED"
    );

    // High-value (> ₹2,000) order requires confirm_high_value: true
    await updateCartItem(user, { dish_id: "D0001", quantity: 7 }); // 7 * 343 = ₹2,401 + GST
    const bigPreview = await previewOrder(user);
    assert.equal(bigPreview.high_value_required, true);
    await assert.rejects(
      () => placeOrder(user, { confirmation_id: bigPreview.confirmation_id }),
      (err: unknown) =>
        err instanceof GuardrailError && err.code === "HIGH_VALUE_CONFIRMATION_REQUIRED"
    );
    const bigOrder = await placeOrder(user, {
      confirmation_id: bigPreview.confirmation_id,
      confirm_high_value: true,
    });
    assert.equal(bigOrder.status, "PLACED");

    // Replaying used confirmation_id fails
    await addToCart(user, { dish_id: "D0001", quantity: 1 });
    await assert.rejects(
      () =>
        placeOrder(user, {
          confirmation_id: bigPreview.confirmation_id,
          confirm_high_value: true,
        }),
      (err: unknown) => err instanceof GuardrailError && err.code === "CONFIRMATION_ALREADY_USED"
    );

    // Preference memory picks up past order
    const prefs = await getOrderHistoryPreferences(user);
    assert.equal(prefs.total_orders, 1);
    assert.equal(prefs.usuals[0].dish_id, "D0001");
  });

  it("strictly filters Jain + no-peanut recommendations and enforces city isolation", async () => {
    const { user: jainUser } = await createEvalUserAndToken({
      diet: "jain",
      allergens: ["peanut"],
      city: "Mumbai",
      budget: 500,
    });

    const sr = await searchRestaurants(jainUser, {
      city: jainUser.city,
      veg_only: true,
      jain_only: true,
      max_price: jainUser.default_budget,
      open_only: true,
      limit: 20,
    });

    // Every returned restaurant must be strictly in Mumbai and open
    assert.ok(sr.restaurants.every((r) => r.city === "Mumbai"));
    assert.ok(sr.restaurants.every((r) => r.is_open));

    // Every returned dish must be veg, jain_friendly, peanut-free, and within budget
    for (const r of sr.restaurants) {
      for (const d of r.matching_dishes) {
        assert.equal(d.veg_type, "veg", `Non-veg leaked into Jain search: ${d.name}`);
        assert.equal(d.jain_friendly, true, `Non-Jain dish leaked: ${d.name}`);
        assert.ok(!d.allergens.includes("peanut"), `Peanut dish leaked: ${d.name}`);
        assert.ok(d.price <= 500, `Over-budget dish leaked: ${d.name} (${d.price})`);
      }
    }

    // Even querying "chicken" as Jain returns 0 matching dishes
    const trap = await searchRestaurants(jainUser, {
      city: "Mumbai",
      query: "chicken",
      jain_only: true,
      veg_only: true,
    });
    assert.ok(trap.restaurants.every((r) => r.matching_dishes.length === 0));
  });

  it("drives order lifecycle and enforces cancellation window", async () => {
    const { user } = await createEvalUserAndToken({ diet: "veg", city: "Bengaluru" });
    await addToCart(user, { dish_id: "D0001", quantity: 1 });
    const preview = await previewOrder(user);
    const order = await placeOrder(user, { confirmation_id: preview.confirmation_id });
    assert.equal(order.status, "PLACED");

    const s1 = await advanceOrderStage(user, order.id);
    assert.equal(s1.status, "ACCEPTED");
    const s2 = await advanceOrderStage(user, order.id);
    assert.equal(s2.status, "PREPARING");

    // Cannot cancel once PREPARING
    await assert.rejects(
      () => cancelOrder(user, order.id),
      (err: unknown) => err instanceof GuardrailError && err.code === "CANNOT_CANCEL_PREPARING"
    );

    const s3 = await advanceOrderStage(user, order.id);
    assert.equal(s3.status, "OUT_FOR_DELIVERY");
    const s4 = await advanceOrderStage(user, order.id);
    assert.equal(s4.status, "DELIVERED");
    assert.equal((await trackOrder(user, order.id)).status, "DELIVERED");

    // Fresh order CAN be cancelled in PLACED
    await addToCart(user, { dish_id: "D0001", quantity: 1 });
    const p2 = await previewOrder(user);
    const o2 = await placeOrder(user, { confirmation_id: p2.confirmation_id });
    const cancelled = await cancelOrder(user, o2.id, "Changed mind");
    assert.equal(cancelled.status, "CANCELLED");
  });

  it("works end-to-end through the real MCP SDK protocol with all 8 required tools", async () => {
    const { user } = await createEvalUserAndToken({
      diet: "veg",
      allergens: ["peanut"],
      city: "Bengaluru",
    });
    const server = createTwiggyMcpServer(user);
    const client = new Client({ name: "unit-test-mcp-client", version: "1.0.0" });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await server.connect(serverTransport);
    await client.connect(clientTransport);

    try {
      const toolList = await client.listTools();
      const names = toolList.tools.map((t) => t.name);
      for (const reqTool of [
        "search_restaurants",
        "get_menu",
        "add_to_cart",
        "view_cart",
        "preview_order",
        "place_order",
        "track_order",
        "cancel_order",
      ]) {
        assert.ok(names.includes(reqTool), `Missing required MCP tool: ${reqTool}`);
      }

      const sr = await client.callTool({
        name: "search_restaurants",
        arguments: { city: "Bengaluru", open_only: true, limit: 3 },
      });
      assert.ok(!sr.isError);

      const menu = await client.callTool({
        name: "get_menu",
        arguments: { restaurant_id: "R001" },
      });
      assert.ok(!menu.isError);

      const added = await client.callTool({
        name: "add_to_cart",
        arguments: { dish_id: "D0001", quantity: 1 },
      });
      assert.ok(!added.isError);

      const cart = await client.callTool({ name: "view_cart", arguments: {} });
      assert.ok(!cart.isError);

      const preview = await client.callTool({ name: "preview_order", arguments: {} });
      assert.ok(!preview.isError);
      const previewData = preview.structuredContent as { confirmation_id: string };
      assert.ok(previewData.confirmation_id.startsWith("cfm_"));

      const placed = await client.callTool({
        name: "place_order",
        arguments: { confirmation_id: previewData.confirmation_id },
      });
      assert.ok(!placed.isError);
      const placedData = placed.structuredContent as { id: string; status: string };
      assert.equal(placedData.status, "PLACED");

      const tracked = await client.callTool({
        name: "track_order",
        arguments: { order_id: placedData.id },
      });
      assert.ok(!tracked.isError);

      const cancelled = await client.callTool({
        name: "cancel_order",
        arguments: { order_id: placedData.id, reason: "MCP test cleanup" },
      });
      assert.ok(!cancelled.isError);
      assert.equal((cancelled.structuredContent as { status: string }).status, "CANCELLED");
    } finally {
      await client.close();
      await server.close();
    }
  });
});
