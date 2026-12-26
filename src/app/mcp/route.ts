import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { resolveAuthUser } from "@/lib/auth";
import { createTwiggyMcpServer } from "@/lib/mcp-tools";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, Mcp-Session-Id, Last-Event-ID, MCP-Protocol-Version",
  "Access-Control-Expose-Headers": "Mcp-Session-Id",
};

function withCors(res: Response): Response {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS_HEADERS)) {
    if (!headers.has(k)) headers.set(k, v);
  }
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

function unauthorizedResponse(): Response {
  return new Response(
    JSON.stringify({
      jsonrpc: "2.0",
      error: {
        code: -32001,
        message:
          "Unauthorized. Provide Authorization: Bearer <token>. Create a test token via POST /api/eval/token.",
      },
      id: null,
    }),
    {
      status: 401,
      headers: {
        "Content-Type": "application/json",
        "WWW-Authenticate": 'Bearer realm="twiggy-genie-mcp"',
        ...CORS_HEADERS,
      },
    }
  );
}

async function handleMcpRequest(req: Request): Promise<Response> {
  const user = await resolveAuthUser(req);
  if (!user) {
    return unauthorizedResponse();
  }

  const server = createTwiggyMcpServer(user);
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  await server.connect(transport);
  try {
    const response = await transport.handleRequest(req);
    return withCors(response);
  } finally {
    // Allow transport response stream to finish cleanly in stateless mode
    if (req.method === "POST") {
      await server.close().catch(() => {});
    }
  }
}

export async function OPTIONS(): Promise<Response> {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: Request): Promise<Response> {
  return handleMcpRequest(req);
}

export async function GET(req: Request): Promise<Response> {
  const user = await resolveAuthUser(req);
  if (!user) {
    return unauthorizedResponse();
  }
  // Stateless Streamable HTTP server returns 405 on SSE GET if not maintaining persistent sessions
  return withCors(
    new Response(
      JSON.stringify({
        ok: true,
        server: "twiggy-genie",
        protocol: "MCP Streamable HTTP (stateless)",
        endpoint: "/mcp",
        authenticated_user: user.id,
        tools: [
          "search_restaurants",
          "get_menu",
          "add_to_cart",
          "view_cart",
          "preview_order",
          "place_order",
          "track_order",
          "cancel_order",
          "update_cart_item",
          "remove_from_cart",
          "clear_cart",
          "get_profile",
          "get_recommendations",
        ],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    )
  );
}

export async function DELETE(): Promise<Response> {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}
