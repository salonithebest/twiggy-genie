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
        } else if (data.type === "done") es.close();
      } catch {
        // ignore
      }
    };
    es.onerror = () => es.close();
    return () => es.close();
  }, [order.id, order.status, onOrderUpdated]);

  useEffect(() => {
    if (order.status === "DELIVERED" || order.status === "CANCELLED") return;
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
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
    <div className="rounded-3xl bg-[#171513] border border-white/10 shadow-2xl overflow-hidden">
      <div className="sprocket-strip" aria-hidden="true">
        {Array.from({ length: 12 }).map((_, i) => (
          <span key={`t-${i}`} className="sprocket-hole" />
        ))}
      </div>

      <div className="p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono-num text-xs font-bold text-[#FFF7EA]">{order.id}</span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                  order.status === "CANCELLED"
                    ? "bg-red-500/20 text-red-300"
                    : order.status === "DELIVERED"
                    ? "bg-[#22D36B] text-[#0D0C0B]"
                    : "bg-[#FFD13B] text-[#0D0C0B]"
                }`}
              >
                {order.status.replace(/_/g, " ")}
              </span>
            </div>
            <p className="text-xs text-[#C9BFA9] mt-1">
              {order.restaurant_names.join(", ")} · {formatINR(order.total)}
            </p>
          </div>

          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-[#C9BFA9] font-semibold">
              {order.status === "DELIVERED"
                ? "Delivered"
                : order.status === "CANCELLED"
                ? "Cancelled"
                : "ETA countdown"}
            </div>
            <div className="font-mono-num text-2xl sm:text-3xl font-bold text-[#FFD13B] leading-none mt-0.5">
              {order.status === "DELIVERED"
                ? "00:00"
                : order.status === "CANCELLED"
                ? "--:--"
                : `${mins}:${secs}`}
            </div>
          </div>
        </div>

        {order.status === "CANCELLED" ? (
          <div className="p-3 rounded-2xl bg-[#2C1412] border border-[#FF5722]/40 text-[#FFD6CC] text-xs font-semibold flex items-center gap-2">
            <XCircle className="w-4 h-4" /> Order cancelled.
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2.5">
            {SCENES.map((scene, idx) => {
              const reached = idx <= activeScene;
              const current = idx === activeScene;
              return (
                <div
                  key={scene.key}
                  className={`p-3 rounded-2xl border transition ${
                    current
                      ? "bg-[#FFD13B] text-[#0D0C0B] border-[#FFD13B] shadow-md"
                      : reached
                      ? "bg-[#22D36B]/20 text-[#6CF0A1] border-[#22D36B]/40"
                      : "bg-white/[0.04] text-[#9D9380] border-white/[0.08]"
                  }`}
                >
                  <div className="font-mono-num text-[10px] font-bold opacity-75">
                    SC.{scene.frame}
                  </div>
                  <div className="font-bold text-sm leading-tight mt-0.5">{scene.label}</div>
                </div>
              );
            })}
          </div>
        )}

        {!compact && (
          <div className="pt-3 border-t border-white/[0.08] space-y-1.5">
            {order.items.map((item) => (
              <div key={item.dish_id} className="flex justify-between text-xs text-[#FFF7EA]">
                <span>
                  {item.quantity}× {item.dish_name}
                </span>
                <span className="font-mono-num text-[#FFD13B] font-bold">
                  {formatINR(item.line_total)}
                </span>
              </div>
            ))}
            <div className="flex items-center gap-1.5 text-[11px] text-[#C9BFA9] pt-1">
              <MapPin className="w-3.5 h-3.5 text-[#22D36B] shrink-0" />
              <span className="truncate">{order.delivery_address}</span>
            </div>
          </div>
        )}

        {error && (
          <div className="p-2.5 rounded-xl bg-[#2C1412] text-[#FFD6CC] text-xs font-semibold">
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
                className="px-3.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-[#FFD13B] text-[#FFF7EA] hover:text-[#0D0C0B] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50"
              >
                <FastForward className="w-3.5 h-3.5" />
                Advance ({rawIdx + 1}/5)
              </button>
            )}
            {canCancel && (
              <button
                type="button"
                disabled={busy}
                onClick={handleCancel}
                className="px-3.5 py-1.5 rounded-full bg-red-500/15 hover:bg-red-500 text-red-300 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50"
              >
                <XCircle className="w-3.5 h-3.5" />
                Cancel order
              </button>
            )}
          </div>
        )}
      </div>

      <div className="sprocket-strip" aria-hidden="true">
        {Array.from({ length: 12 }).map((_, i) => (
          <span key={`b-${i}`} className="sprocket-hole" />
        ))}
      </div>
    </div>
  );
}
