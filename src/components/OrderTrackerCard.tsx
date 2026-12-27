"use client";

import { useEffect, useState } from "react";
import {
  Banknote,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  FastForward,
  MapPin,
  Phone,
  Smartphone,
  User,
  X,
  XCircle,
} from "lucide-react";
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

const CANCEL_REASONS = [
  "Changed my mind",
  "Ordered by mistake",
  "Taking too long",
  "Found a better option",
  "Need to change address",
  "Other",
];

function sceneIndexForStatus(status: OrderRecord["status"]): number {
  if (status === "DELIVERED") return 2;
  if (status === "OUT_FOR_DELIVERY") return 1;
  return 0;
}

function paymentBadgeLabel(order: OrderRecord): { label: string; Icon: typeof Banknote; isPaid: boolean } {
  if (order.payment_method === "upi") return { label: "UPI · Paid (Demo)", Icon: Smartphone, isPaid: true };
  if (order.payment_method === "card") return { label: "Card · Paid (Demo)", Icon: CreditCard, isPaid: true };
  return { label: "Cash on Delivery", Icon: Banknote, isPaid: false };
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
  const [showTimeline, setShowTimeline] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [selectedReason, setSelectedReason] = useState<string>("Changed my mind");
  const [customReason, setCustomReason] = useState<string>("");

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
  const payMeta = paymentBadgeLabel(order);
  const PayIcon = payMeta.Icon;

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

  async function handleConfirmCancel() {
    const finalReason =
      selectedReason === "Other"
        ? customReason.trim() || "Other reason"
        : customReason.trim()
        ? `${selectedReason} — ${customReason.trim()}`
        : selectedReason;

    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${order.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: finalReason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Cannot cancel order.");
        return;
      }
      setOrder(data);
      onOrderUpdated?.(data);
      setCancelOpen(false);
      setCustomReason("");
    } finally {
      setBusy(false);
    }
  }

  const cancelledMsg =
    order.events.find((e) => e.status === "CANCELLED")?.message ?? "Order cancelled.";

  return (
    <div className="rounded-3xl bg-[#FFFFFF] comic-heavy comic-shadow overflow-hidden">
      <div className="p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center flex-wrap gap-2">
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
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[#11110F] text-[10px] font-bold ${
                  payMeta.isPaid ? "bg-[#E7F9E0] text-[#0F6E2A]" : "bg-[#FFF3CD] text-[#7A5100]"
                }`}
              >
                <PayIcon className="w-3 h-3" /> {payMeta.label}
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
                : "Estimated arrival"}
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
          <div className="p-3 rounded-2xl bg-[#FFE5E5] border-2 border-[#11110F] text-[#B31924] text-xs font-bold flex items-start gap-2">
            <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{cancelledMsg}</span>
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
                      ? "bg-[#FFC521] text-[#11110F] shadow-[2px_2px_0_#11110F]"
                      : reached
                      ? "bg-[#E7F9E0] text-[#0F6E2A]"
                      : "bg-[#F3EAD6] text-[#8A806E]"
                  }`}
                >
                  <div className="font-mono-num text-[10px] font-extrabold opacity-75">
                    STEP {scene.frame}
                  </div>
                  <div className="font-extrabold text-xs sm:text-sm leading-tight mt-0.5">
                    {scene.label}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Order items + real delivery contact details */}
        {!compact && (
          <div className="pt-3 border-t-2 border-dashed border-[#E5DAC2] space-y-2">
            <div className="space-y-1">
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
            </div>

            <div className="rounded-xl bg-[#FFFAF0] border border-[#E5DAC2] p-2.5 space-y-1 text-[11px] font-semibold text-[#5A5344]">
              {(order.recipient_name || order.contact_phone) && (
                <div className="flex flex-wrap items-center gap-3 text-[#11110F]">
                  {order.recipient_name && (
                    <span className="inline-flex items-center gap-1 font-bold">
                      <User className="w-3 h-3 text-[#FF6500]" /> {order.recipient_name}
                    </span>
                  )}
                  {order.contact_phone && (
                    <span className="inline-flex items-center gap-1 font-mono-num font-bold">
                      <Phone className="w-3 h-3 text-[#0F8A3B]" /> {order.contact_phone}
                    </span>
                  )}
                </div>
              )}
              <div className="flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#FF6500] shrink-0 mt-0.5" />
                <span>{order.delivery_address}</span>
              </div>
              {order.delivery_note && (
                <div className="text-[#11110F] font-bold">
                  Delivery note: <span className="font-medium text-[#5A5344]">{order.delivery_note}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {error && (
          <div className="p-2.5 rounded-xl bg-[#FFE5E5] border-2 border-[#11110F] text-[#B31924] text-xs font-extrabold">
            {error}
          </div>
        )}

        {/* Action buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap gap-2">
            {canAdvance && (
              <button
                type="button"
                disabled={busy}
                onClick={handleAdvance}
                className="pal-btn px-3.5 py-1.5 rounded-full bg-[#FF6500] text-[#FFFAF0] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <FastForward className="w-3.5 h-3.5" />
                Next stage ({rawIdx + 1}/5)
              </button>
            )}
            {canCancel && !cancelOpen && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setCancelOpen(true)}
                className="px-3.5 py-1.5 rounded-full bg-[#FFE5E5] hover:bg-[#FE1701] text-[#B31924] hover:text-[#FFFAF0] border-2 border-[#11110F] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50"
              >
                <XCircle className="w-3.5 h-3.5" />
                Cancel order
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowTimeline((v) => !v)}
            className="text-[11px] font-bold text-[#5A5344] hover:text-[#11110F] inline-flex items-center gap-1 cursor-pointer"
          >
            {showTimeline ? "Hide updates" : "Updates"}
            {showTimeline ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Inline Cancel Reason Picker */}
        {cancelOpen && (
          <div className="p-4 rounded-2xl bg-[#FFF6F5] border-2 border-[#FE1701] space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-display text-sm uppercase text-[#B31924]">
                Why are you cancelling?
              </h4>
              <button
                type="button"
                onClick={() => setCancelOpen(false)}
                aria-label="Close cancel reason dialog"
                className="p-1 rounded-full hover:bg-[#FFE5E5] text-[#11110F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {CANCEL_REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setSelectedReason(r)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold border-2 cursor-pointer transition ${
                    selectedReason === r
                      ? "bg-[#FE1701] text-[#FFFAF0] border-[#11110F]"
                      : "bg-[#FFFFFF] text-[#11110F] border-[#D4CBB8] hover:border-[#11110F]"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <input
              value={customReason}
              onChange={(e) => setCustomReason(e.target.value)}
              placeholder={
                selectedReason === "Other"
                  ? "Tell us briefly why..."
                  : "Optional note (e.g. want to order something else)"
              }
              className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border-2 border-[#11110F] text-xs font-semibold text-[#11110F]"
            />

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelOpen(false)}
                className="px-4 py-1.5 rounded-full bg-[#FFFFFF] border-2 border-[#11110F] text-xs font-extrabold text-[#11110F] cursor-pointer"
              >
                Keep order
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleConfirmCancel()}
                className="pal-btn px-4 py-1.5 rounded-full bg-[#FE1701] text-[#FFFAF0] text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                {busy ? "Cancelling..." : "Confirm cancel"}
              </button>
            </div>
          </div>
        )}

        {/* Order Event Timeline */}
        {showTimeline && (
          <div className="pt-2 border-t border-[#E5DAC2] space-y-1.5">
            {order.events.map((ev, i) => (
              <div key={i} className="flex items-start gap-2 text-[11px] text-[#5A5344]">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#0F8A3B] shrink-0 mt-0.5" />
                <div className="flex-1">
                  <span className="font-bold text-[#11110F]">{ev.status.replace(/_/g, " ")}</span>{" "}
                  — {ev.message}
                </div>
                <span className="font-mono-num text-[10px] shrink-0">
                  {new Date(ev.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
