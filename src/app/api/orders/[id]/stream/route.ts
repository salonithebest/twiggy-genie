import { resolveAuthUser } from "@/lib/auth";
import { trackOrder } from "@/lib/commerce";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * G3: Real-time order tracking pushed via Server-Sent Events (SSE).
 */
export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await resolveAuthUser(req);
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }
  const { id } = await context.params;
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let lastStatus = "";
      let closed = false;
      req.signal.addEventListener("abort", () => {
        closed = true;
      });

      const send = (data: unknown) => {
        if (closed) return;
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      for (let i = 0; i < 40 && !closed; i++) {
        try {
          const order = await trackOrder(user, id);
          if (order.status !== lastStatus || i === 0) {
            lastStatus = order.status;
            send({ type: "order", order });
          } else {
            send({ type: "ping", status: order.status });
          }
          if (order.status === "DELIVERED" || order.status === "CANCELLED") {
            send({ type: "done", status: order.status });
            break;
          }
        } catch (err) {
          send({ type: "error", message: err instanceof Error ? err.message : "Order not found" });
          break;
        }
        await new Promise((r) => setTimeout(r, 3000));
      }

      if (!closed) {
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
