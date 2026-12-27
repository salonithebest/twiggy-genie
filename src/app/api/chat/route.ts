import type { ModelMessage } from "ai";
import { resolveAuthUser, extractBearerToken } from "@/lib/auth";
import { runGenieStream } from "@/lib/agent";
import { viewCart } from "@/lib/commerce";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
}

/**
 * M4 + G1: Streaming SSE Genie chat endpoint.
 * Runs Genie connected to the SAME Twiggy MCP server tools, emitting:
 *   - { type: "tool", trace }
 *   - { type: "text-delta", delta }
 *   - { type: "cart", cart }
 *   - { type: "order", order }
 *   - { type: "meta", provider, model, usage }
 *   - { type: "error", code, message }
 *   - { type: "done" }
 */
export async function POST(req: Request) {
  const user = await resolveAuthUser(req);
  if (!user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const body = (await req.json().catch(() => null)) as {
    messages?: IncomingMessage[];
  } | null;

  const incoming = Array.isArray(body?.messages) ? body!.messages : [];
  const messages: ModelMessage[] = incoming
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim().length > 0)
    .slice(-10)
    .map((m) => ({
      role: m.role,
      content: m.content,
    }));

  if (messages.length === 0) {
    return new Response(JSON.stringify({ error: "No messages provided" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Ensure last message is from user (Gemini 3.5 rejects conversations ending with model role)
  if (messages[messages.length - 1].role !== "user") {
    return new Response(JSON.stringify({ error: "Last message must be from user" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const origin = new URL(req.url).origin;
  const bearerToken = extractBearerToken(req) ?? undefined;
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (payload: Record<string, unknown>) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
      };

      try {
        send({ type: "status", text: "Checking open kitchens for you..." });
        await runGenieStream({
          user,
          messages,
          bearerToken,
          mcpUrl: `${origin}/mcp`,
          onEvent: send,
          onCartChanged: async () => {
            const cart = await viewCart(user);
            send({ type: "cart", cart });
          },
        });
        const finalCart = await viewCart(user);
        send({ type: "cart", cart: finalCart });
        send({ type: "done" });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg === "NO_LLM_API_KEY") {
          send({
            type: "error",
            code: "NO_LLM_API_KEY",
            message:
              "No LLM API key configured yet. Add GOOGLE_GENERATIVE_AI_API_KEY (recommended: gemini-3.5-flash-lite), GROQ_API_KEY, OPENROUTER_API_KEY, or OPENAI_API_KEY to .env.local (and Vercel env vars) to enable live Genie chat. Meanwhile, Explore, Cart, Preview, Place Order, Group Orders, and the /mcp server are all live!",
          });
        } else {
          send({
            type: "error",
            code: "AGENT_ERROR",
            message: `Genie hit an error: ${msg}`,
          });
        }
      } finally {
        try {
          controller.close();
        } catch {
          // ignore
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
