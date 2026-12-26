"use client";

import { useEffect, useState } from "react";
import { FastForward, MapPin, XCircle } from "lucide-react";
import { ORDER_LIFECYCLE, type OrderRecord } from "@/lib/types";
import { formatINR } from "@/lib/utils";

interface OrderTrackerCardProps {
  initialOrder: OrderRecord;
  onOrderUpdated?: (order: OrderRecord) => void;
  compact?: boolean;
}

const SCENES = [
  { key: "PREPARING", label: "Cooking", frame: "01" },
  { key: "OUT_FOR_DELIVERY", label: "On the bike", frame: "02" },
  { key: "DELIVERED", label: "At your door", frame: "03" },
];

function sceneIndexForStatus(status: OrderRecord["status"]): number {
  if (status === "DELIVERED") return 2;
  if (status === "OUT_FOR_DELIVERY") return 1;
  return 0;
}

/**
 * Scene 7: Film-strip order tracker with crisp rectangular sprocket holes,
 * scenes Cooking -> On the bike -> At your door, and large mono ETA countdown.
 */
export default function OrderTrackerCard({
  initialOrder,
  onOrderUpdated,
  compact = false,
}: OrderTrackerCardProps) {
  const [order, setOrder] = useState<OrderRecord>(initialOrder);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(initialOrder.eta_minutes * 60);

  useEffect(() => {
    setOrder(initialOrder);
  }, [initialOrder]);

  useEffect(() => {
    if (order.status === "DELIVERED" || order.status === "CANCELLED") return;
    const es = new EventSource(`/api/orders/${order.id}/stream`);
    es.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data);
        if (data.type === "order" && data.order) {
          setOrder(data.order);
          onOrderUpdated?.(data.order);
        } else if (data.type === "done") {
          es.close();
        }
      } catch {
        // ignore parse errors
      }
    };
    es.onerror = () => es.close();
    return () => es.close();
  }, [order.id, order.status, onOrderUpdated]);

  // Countdown tick (mono display)
  useEffect(() => {
    if (order.status === "DELIVERED" || order.status === "CANCELLED") return;
    const t = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [order.status]);

  const activeScene = sceneIndexForStatus(order.status);
  const rawIdx = ORDER_LIFECYCLE.indexOf(order.status);
  const canCancel = order.status === "PLACED" || order.status === "ACCEPTED";
  const canAdvance = order.status !== "DELIVERED" && order.status !== "CANCELLED";

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  async function handleAdvance() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${order.id}/advance`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Failed to update.");
      else {
        setOrder(data);
        onOrderUpdated?.(data);
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleCancel() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${order.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Cancelled by user" }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Cannot cancel order.");
      else {
        setOrder(data);
        onOrderUpdated?.(data);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bg-[#0A0A0A] border-2 border-[#FFD60A] shadow-hard overflow-hidden">
      {/* Top film sprocket holes */}
      <div className="sprocket-strip" aria-hidden="true">
        {Array.from({ length: 12 }).map((_, i) => (
          <span key={`t-${i}`} className="sprocket-hole" />
        ))}
      </div>

      <div className="p-4 space-y-3 bg-[#12171A] border-y-2 border-[#2A3136]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono-num text-xs font-bold text-[#FFF4E0]">{order.id}</span>
              <span
                className={`font-mono-num text-[10px] font-bold uppercase px-2 py-0.5 ${
                  order.status === "CANCELLED"
                    ? "bg-[#FF2D2D] text-[#0A0A0A]"
                    : order.status === "DELIVERED"
                    ? "bg-[#C8FF00] text-[#0A0A0A]"
                    : "bg-[#FFD60A] text-[#0A0A0A]"
                }`}
              >
                {order.status.replace(/_/g, " ")}
              </span>
            </div>
            <p className="text-xs text-[#D1C4AC] mt-1">
              {order.restaurant_names.join(", ")} · {formatINR(order.total)}
            </p>
          </div>

          {/* Large mono ETA countdown */}
          <div className="text-right">
            <div className="font-mono-num text-[10px] uppercase text-[#D1C4AC]">
              {order.status === "DELIVERED"
                ? "wrapped"
                : order.status === "CANCELLED"
                ? "cut"
                : "eta countdown"}
            </div>
            <div className="font-mono-num text-3xl font-bold text-[#FFD60A] leading-none">
              {order.status === "DELIVERED"
                ? "00:00"
                : order.status === "CANCELLED"
                ? "--:--"
                : `${mins}:${secs}`}
            </div>
          </div>
        </div>

        {order.status === "CANCELLED" ? (
          <div className="p-3 bg-[#2B0C0C] border-2 border-[#FF2D2D] text-[#FFD6D6] text-xs font-bold flex items-center gap-2">
            <XCircle className="w-4 h-4" /> Order cancelled.
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {SCENES.map((scene, idx) => {
              const reached = idx <= activeScene;
              const current = idx === activeScene;
              return (
                <div
                  key={scene.key}
                  className={`p-2.5 border-2 ${
                    current
                      ? "bg-[#FFD60A] text-[#0A0A0A] border-[#0A0A0A]"
                      : reached
                      ? "bg-[#C8FF00] text-[#0A0A0A] border-[#0A0A0A]"
                      : "bg-[#0A0A0A] text-[#D1C4AC] border-[#2A3136]"
                  }`}
                >
                  <div className="font-mono-num text-[10px] font-bold opacity-75">
                    SC.{scene.frame}
                  </div>
                  <div className="font-display text-base leading-tight">{scene.label}</div>
                </div>
              );
            })}
          </div>
        )}

        {!compact && (
          <div className="pt-2 border-t border-[#2A3136] space-y-1">
            {order.items.map((item) => (
              <div key={item.dish_id} className="flex justify-between text-xs text-[#FFF4E0]">
                <span>
                  {item.quantity}× {item.dish_name}
                </span>
                <span className="font-mono-num text-[#FFD60A] font-bold">
                  {formatINR(item.line_total)}
                </span>
              </div>
            ))}
            <div className="flex items-center gap-1.5 text-[11px] text-[#D1C4AC] pt-1">
              <MapPin className="w-3 h-3 text-[#C8FF00] shrink-0" />
              <span className="truncate">{order.delivery_address}</span>
            </div>
          </div>
        )}

        {error && (
          <div className="p-2 bg-[#2B0C0C] border border-[#FF2D2D] text-[#FFD6D6] text-xs font-bold">
            {error}
          </div>
        )}

        {(canAdvance || canCancel) && (
          <div className="flex flex-wrap gap-2 pt-1">
            {canAdvance && (
              <button
                type="button"
                disabled={busy}
                onClick={handleAdvance}
                className="px-3 py-1.5 bg-[#0A0A0A] hover:bg-[#FFD60A] text-[#FFF4E0] hover:text-[#0A0A0A] border-2 border-[#2A3136] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <FastForward className="w-3.5 h-3.5" />
                Next scene ({rawIdx + 1}/5)
              </button>
            )}
            {canCancel && (
              <button
                type="button"
                disabled={busy}
                onClick={handleCancel}
                className="px-3 py-1.5 bg-[#2B0C0C] hover:bg-[#FF2D2D] text-[#FFD6D6] hover:text-[#0A0A0A] border-2 border-[#FF2D2D] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <XCircle className="w-3.5 h-3.5" />
                Cancel order
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bottom film sprocket holes */}
      <div className="sprocket-strip" aria-hidden="true">
        {Array.from({ length: 12 }).map((_, i) => (
          <span key={`b-${i}`} className="sprocket-hole" />
        ))}
      </div>
    </div>
  );
}
