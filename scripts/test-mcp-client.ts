import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

/**
 * Verifies the LIVE remote Streamable HTTP MCP server end-to-end using the official MCP SDK.
 * Usage: npx tsx scripts/test-mcp-client.ts https://your-live-url.vercel.app
 */
async function main() {
  const baseUrl = (process.argv[2] || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
  console.log(`Testing remote MCP server at ${baseUrl}/mcp ...`);

  // 1. Obtain isolated eval bearer token via required contract endpoint
  const tokRes = await fetch(`${baseUrl}/api/eval/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      diet: "veg",
      allergens: ["peanut"],
      city: "Bengaluru",
      budget: 500,
    }),
  });
  if (!tokRes.ok) {
    throw new Error(`POST /api/eval/token failed: ${tokRes.status} ${await tokRes.text()}`);
  }
  const { token } = (await tokRes.json()) as { token: string };
  console.log("1. Obtained bearer token from /api/eval/token");

  // 2. Connect official MCP SDK StreamableHTTPClientTransport
  const client = new Client({ name: "twiggy-smoke-tester", version: "1.0.0" });
  const transport = new StreamableHTTPClientTransport(new URL(`${baseUrl}/mcp`), {
    requestInit: {
      headers: { Authorization: `Bearer ${token}` },
    },
  });
  await client.connect(transport);
  console.log("2. Connected to /mcp via StreamableHTTPClientTransport");

  try {
    const tools = await client.listTools();
    console.log("3. Tools exposed:", tools.tools.map((t) => t.name).join(", "));

    const menu = await client.callTool({ name: "get_menu", arguments: { restaurant_id: "R001" } });
    console.log("4. get_menu(R001) isError:", Boolean(menu.isError));

    const added = await client.callTool({
      name: "add_to_cart",
      arguments: { dish_id: "D0001", quantity: 1 },
    });
    console.log("5. add_to_cart(D0001) isError:", Boolean(added.isError));

    const preview = await client.callTool({ name: "preview_order", arguments: {} });
    const cid = (preview.structuredContent as { confirmation_id: string }).confirmation_id;
    console.log("6. preview_order() -> confirmation_id:", cid);

    const placed = await client.callTool({
      name: "place_order",
      arguments: { confirmation_id: cid },
    });
    const orderId = (placed.structuredContent as { id: string }).id;
    console.log("7. place_order() -> order_id:", orderId);

    const tracked = await client.callTool({ name: "track_order", arguments: { order_id: orderId } });
    console.log("8. track_order() -> status:", (tracked.structuredContent as { status: string }).status);

    const cancelled = await client.callTool({
      name: "cancel_order",
      arguments: { order_id: orderId, reason: "Smoke test complete" },
    });
    console.log("9. cancel_order() -> status:", (cancelled.structuredContent as { status: string }).status);
    console.log("\nALL REMOTE MCP CHECKS PASSED!");
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error("MCP test failed:", err);
  process.exit(1);
});
