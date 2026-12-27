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
    <div className="rounded-3xl bg-[#FFFFFF] comic-heavy comic-shadow overflow-hidden">
      <div className="sprocket-strip" aria-hidden="true">
        {Array.from({ length: 12 }).map((_, i) => (
          <span key={`t-${i}`} className="sprocket-hole" />
        ))}
      </div>

      <div className="p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono-num text-xs font-extrabold text-[#11110F]">
                {order.id}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full border-2 border-[#11110F] text-[10px] font-extrabold uppercase ${
                  order.status === "CANCELLED"
                    ? "bg-[#FE1701] text-[#FFFAF0]"
                    : order.status === "DELIVERED"
                    ? "bg-[#5AC52F] text-[#11110F]"
                    : "bg-[#FFC521] text-[#11110F]"
                }`}
              >
                {order.status.replace(/_/g, " ")}
              </span>
            </div>
            <p className="text-xs font-bold text-[#5A5344] mt-1">
              {order.restaurant_names.join(", ")} · {formatINR(order.total)}
            </p>
          </div>

          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-[#5A5344] font-extrabold">
              {order.status === "DELIVERED"
                ? "Delivered"
                : order.status === "CANCELLED"
                ? "Cancelled"
                : "ETA countdown"}
            </div>
            <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-[#FF6500] leading-none mt-0.5">
              {order.status === "DELIVERED"
                ? "00:00"
                : order.status === "CANCELLED"
                ? "--:--"
                : `${mins}:${secs}`}
            </div>
          </div>
        </div>

        {order.status === "CANCELLED" ? (
          <div className="p-3 rounded-2xl bg-[#FFE5E5] border-2 border-[#11110F] text-[#B31924] text-xs font-extrabold flex items-center gap-2">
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
                  className={`p-3 rounded-2xl border-2 border-[#11110F] transition ${
                    current
                      ? "bg-[#FFC521] text-[#11110F] shadow-[3px_3px_0_#11110F]"
                      : reached
                      ? "bg-[#E7F9E0] text-[#0F6E2A]"
                      : "bg-[#F3EAD6] text-[#8A806E]"
                  }`}
                >
                  <div className="font-mono-num text-[10px] font-extrabold opacity-75">
                    SC.{scene.frame}
                  </div>
                  <div className="font-extrabold text-xs sm:text-sm leading-tight mt-0.5">
                    {scene.label}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!compact && (
          <div className="pt-3 border-t-2 border-dashed border-[#E5DAC2] space-y-1.5">
            {order.items.map((item) => (
              <div key={item.dish_id} className="flex justify-between text-xs font-bold text-[#11110F]">
                <span>
                  {item.quantity}× {item.dish_name}
                </span>
                <span className="font-mono-num font-extrabold">
                  {formatINR(item.line_total)}
                </span>
              </div>
            ))}
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#5A5344] pt-1">
              <MapPin className="w-3.5 h-3.5 text-[#FF6500] shrink-0" />
              <span className="truncate">{order.delivery_address}</span>
            </div>
          </div>
        )}

        {error && (
          <div className="p-2.5 rounded-xl bg-[#FFE5E5] border-2 border-[#11110F] text-[#B31924] text-xs font-extrabold">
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
                className="pal-btn px-3.5 py-1.5 rounded-full bg-[#FF6500] text-[#FFFAF0] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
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
                className="px-3.5 py-1.5 rounded-full bg-[#FFE5E5] hover:bg-[#FE1701] text-[#B31924] hover:text-[#FFFAF0] border-2 border-[#11110F] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50"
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
