"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  FastForward,
  MapPin,
  Package,
  Truck,
  Utensils,
  XCircle,
} from "lucide-react";
import { ORDER_LIFECYCLE, type OrderRecord } from "@/lib/types";
import { formatINR } from "@/lib/utils";

interface OrderTrackerCardProps {
  initialOrder: OrderRecord;
  onOrderUpdated?: (order: OrderRecord) => void;
  compact?: boolean;
}

const STEP_LABELS: Record<string, { label: string; icon: typeof Package }> = {
  PLACED: { label: "Placed", icon: Package },
  ACCEPTED: { label: "Accepted", icon: CheckCircle2 },
  PREPARING: { label: "Cooking", icon: Utensils },
  OUT_FOR_DELIVERY: { label: "Riding", icon: Truck },
  DELIVERED: { label: "Enjoy!", icon: CheckCircle2 },
};

export default function OrderTrackerCard({
  initialOrder,
  onOrderUpdated,
  compact = false,
}: OrderTrackerCardProps) {
  const [order, setOrder] = useState<OrderRecord>(initialOrder);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const currentIdx = ORDER_LIFECYCLE.indexOf(order.status);
  const canCancel = order.status === "PLACED" || order.status === "ACCEPTED";
  const canAdvance = order.status !== "DELIVERED" && order.status !== "CANCELLED";

  async function handleAdvance() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${order.id}/advance`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Failed to update");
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
      if (!res.ok) setError(data.error || "Cannot cancel order");
      else {
        setOrder(data);
        onOrderUpdated?.(data);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-[24px] border-2 border-[#2A312A] bg-[#141714] p-4 chunky-card">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-display text-sm font-extrabold text-[#FFF7E6]">
              {order.id}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                order.status === "CANCELLED"
                  ? "bg-red-600 text-white"
                  : order.status === "DELIVERED"
                  ? "bg-[#00C853] text-[#0B0D0B]"
                  : "bg-[#FFC900] text-[#0B0D0B]"
              }`}
            >
              {order.status.replace(/_/g, " ")}
            </span>
          </div>
          <p className="text-xs text-[#9AA89D] mt-0.5 font-medium">
            {order.restaurant_names.join(", ")} · {formatINR(order.total)}
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#FFC900]">
          <Clock className="w-3.5 h-3.5" />
          {order.status === "DELIVERED"
            ? "Delivered"
            : order.status === "CANCELLED"
            ? "Cancelled"
            : `${order.eta_minutes}m`}
        </div>
      </div>

      {order.status === "CANCELLED" ? (
        <div className="flex items-center gap-2 text-xs text-red-300 bg-red-500/15 border border-red-500/40 rounded-xl px-3 py-2 font-bold">
          <XCircle className="w-4 h-4 shrink-0" />
          Order cancelled.
        </div>
      ) : (
        <div className="grid grid-cols-5 gap-1.5 my-3">
          {ORDER_LIFECYCLE.map((st, idx) => {
            const done = idx <= currentIdx;
            const Icon = STEP_LABELS[st].icon;
            return (
              <div key={st} className="flex flex-col items-center gap-1">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition ${
                    done
                      ? "bg-[#00C853] text-[#0B0D0B] border-[#0B0D0B]"
                      : "bg-[#1C211C] text-[#6E7C71] border-[#2C342C]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <span
                  className={`text-[10px] font-bold text-center leading-tight ${
                    done ? "text-[#FFF7E6]" : "text-[#6E7C71]"
                  }`}
                >
                  {STEP_LABELS[st].label}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {!compact && (
        <div className="mt-3 pt-3 border-t border-[#262E26] space-y-1.5">
          {order.items.map((item) => (
            <div key={item.dish_id} className="flex justify-between text-xs text-[#C8D4CA]">
              <span>
                {item.quantity}× {item.dish_name}
              </span>
              <span className="font-bold text-[#FFC900]">{formatINR(item.line_total)}</span>
            </div>
          ))}
          <div className="flex items-center gap-1.5 text-[11px] text-[#95A498] pt-1.5">
            <MapPin className="w-3 h-3 text-[#00C853] shrink-0" />
            <span className="truncate">{order.delivery_address}</span>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-2 text-[11px] text-red-300 bg-red-500/15 rounded-lg px-2.5 py-1.5 font-semibold">
          {error}
        </div>
      )}

      {(canAdvance || canCancel) && (
        <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-[#262E26]">
          {canAdvance && (
            <button
              type="button"
              disabled={busy}
              onClick={handleAdvance}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#222822] hover:bg-[#FFC900] text-[#FFF7E6] hover:text-[#0B0D0B] text-xs font-extrabold transition cursor-pointer disabled:opacity-50"
            >
              <FastForward className="w-3.5 h-3.5" />
              Next stage
            </button>
          )}
          {canCancel && (
            <button
              type="button"
              disabled={busy}
              onClick={handleCancel}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/15 hover:bg-red-600 text-red-300 hover:text-white text-xs font-extrabold transition cursor-pointer disabled:opacity-50"
            >
              <XCircle className="w-3.5 h-3.5" />
              Cancel order
            </button>
          )}
        </div>
      )}
    </div>
  );
}
