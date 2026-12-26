"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  Clock,
  Copy,
  Loader2,
  MapPin,
  Maximize2,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { getDishImage } from "@/lib/food-images";
import type { CartSummary, OrderPreviewRecord, OrderRecord, PublicUser } from "@/lib/types";
import { formatINR } from "@/lib/utils";
import GroupInvitePopup from "./GroupInvitePopup";

interface CartPanelProps {
  user: PublicUser;
  cart: CartSummary | null;
  onCartUpdated: (cart: CartSummary) => void;
  onOrderPlaced: (order: OrderRecord) => void;
  isDrawer?: boolean;
  onCloseDrawer?: () => void;
  onExpandFull?: () => void;
}

export default function CartPanel({
  user,
  cart,
  onCartUpdated,
  onOrderPlaced,
  isDrawer = false,
  onCloseDrawer,
  onExpandFull,
}: CartPanelProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<OrderPreviewRecord | null>(null);
  const [highValueAck, setHighValueAck] = useState(false);
  const [groupLink, setGroupLink] = useState<string | null>(null);
  const [groupCode, setGroupCode] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  async function updateQty(dishId: string, quantity: number) {
    setBusy(true);
    setError(null);
    setPreview(null);
    setHighValueAck(false);
    try {
      const res = await fetch("/api/cart/items", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dish_id: dishId, quantity }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Failed to update bag");
      else onCartUpdated(data);
    } finally {
      setBusy(false);
    }
  }

  async function clearAll() {
    setBusy(true);
    setError(null);
    setPreview(null);
    try {
      const res = await fetch("/api/cart", { method: "DELETE" });
      const data = await res.json();
      if (res.ok) onCartUpdated(data);
    } finally {
      setBusy(false);
    }
  }

  async function handlePreview() {
    setBusy(true);
    setError(null);
    setHighValueAck(false);
    try {
      const res = await fetch("/api/orders/preview", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Cannot preview order");
        return;
      }
      setPreview(data);
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmOrder() {
    if (!preview) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmation_id: preview.confirmation_id,
          confirm_high_value: preview.high_value_required ? highValueAck : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not place order.");
        return;
      }
      setPreview(null);
      setHighValueAck(false);
      onOrderPlaced(data);
      const cartRes = await fetch("/api/cart");
      if (cartRes.ok) onCartUpdated(await cartRes.json());
      onCloseDrawer?.();
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateGroup() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/group", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `${user.name.split(" ")[0]}'s Group Order`,
          diet_filter: user.diet === "veg" || user.diet === "jain" ? user.diet : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create group order");
        return;
      }
      const fullUrl = `${window.location.origin}${data.share_path}`;
      setGroupLink(fullUrl);
      setGroupCode(data.group.code);
      setInviteOpen(true);
    } finally {
      setBusy(false);
    }
  }

  async function handleMergeGroup() {
    if (!groupCode) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/group/${groupCode}/merge`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Merge failed");
        return;
      }
      onCartUpdated(data.cart);
      if (data.blocked?.length > 0) {
        setError(
          `Added ${data.added.length} dish(es). Skipped ${data.blocked.length} unsafe item(s).`
        );
      }
    } finally {
      setBusy(false);
    }
  }

  const items = cart?.items ?? [];
  const freeDeliveryThreshold = 199;
  const remainingForFreeDelivery = Math.max(0, freeDeliveryThreshold - (cart?.subtotal ?? 0));
  const freeDeliveryPct = Math.min(
    100,
    Math.round(((cart?.subtotal ?? 0) / freeDeliveryThreshold) * 100)
  );
  const budgetPct =
    cart && cart.default_budget > 0
      ? Math.min(100, Math.round((cart.total / cart.default_budget) * 100))
      : 0;

  return (
    <aside
      className={`h-full flex flex-col bg-[#141815] overflow-hidden ${
        isDrawer
          ? "w-full border-l-2 border-[#FFC900]"
          : "border-2 border-[#2A322B] rounded-[28px] chunky-card"
      }`}
    >
      {/* Header */}
      <div className="px-4 py-3.5 bg-[#0F1210] border-b-2 border-[#232A24] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-[#FFC900] text-[#0B0D0B] border-2 border-[#0B0D0B] flex items-center justify-center shrink-0">
            <ShoppingBag className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base font-extrabold text-[#FFF7E6] leading-none">
              Your Bag
            </h2>
            <p className="text-[11px] text-[#9EB0A2] mt-1 font-bold truncate">
              {cart?.item_count ?? 0} item{(cart?.item_count ?? 0) === 1 ? "" : "s"}
              {cart && cart.eta_minutes > 0 ? ` · ETA ${cart.eta_minutes} mins` : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {items.length > 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={clearAll}
              title="Clear bag"
              className="px-2 py-1 rounded-lg bg-[#1F2520] hover:bg-red-500/20 text-[11px] font-bold text-[#FF7B47] hover:text-red-300 transition inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" /> Clear
            </button>
          )}
          {!isDrawer && onExpandFull && (
            <button
              type="button"
              onClick={onExpandFull}
              title="Open full-height bag view"
              className="p-1.5 rounded-lg bg-[#1F2520] hover:bg-[#FFC900] text-[#C8D4CA] hover:text-[#0B0D0B] transition cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
          {isDrawer && onCloseDrawer && (
            <button
              type="button"
              onClick={onCloseDrawer}
              aria-label="Close bag"
              className="p-1.5 rounded-full bg-[#1F2520] hover:bg-[#FFC900] text-[#FFF7E6] hover:text-[#0B0D0B] transition cursor-pointer"
            >
              <X className="w-4 h-4 stroke-[3]" />
            </button>
          )}
        </div>
      </div>

      {/* Group Order Strip */}
      <div className="px-4 py-2 bg-[#171C18] border-b border-[#242C25] shrink-0">
        {!groupLink ? (
          <button
            type="button"
            disabled={busy}
            onClick={handleCreateGroup}
            className="w-full py-1.5 px-3 rounded-xl border-2 border-dashed border-[#344236] hover:border-[#FFC900] hover:bg-[#6B0A1A]/35 text-[11px] font-extrabold text-[#D6E0D8] hover:text-[#FFC900] transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" /> Order with Friends (Share Link)
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="flex-1 py-1.5 rounded-lg bg-[#6B0A1A] border border-[#FFC900]/60 text-[11px] font-black text-[#FFC900] cursor-pointer hover:bg-[#8A1025] transition inline-flex items-center justify-center gap-1"
            >
              <Users className="w-3 h-3" /> {groupCode} · Invite
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(groupLink);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              className="p-1.5 rounded-lg bg-[#222923] text-[#FFC900] hover:bg-[#2F3830] cursor-pointer"
              title="Copy link"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleMergeGroup}
              className="px-2.5 py-1.5 rounded-lg bg-[#FFC900] text-[#0B0D0B] text-[11px] font-black hover:bg-[#FFD83B] transition cursor-pointer"
            >
              Pull
            </button>
          </div>
        )}
      </div>

      {/* Free Delivery Progress Bar */}
      {items.length > 0 && cart && (
        <div className="px-4 py-2 bg-[#0F1410] border-b border-[#232A24] shrink-0">
          <div className="flex items-center justify-between text-[11px] font-bold mb-1">
            {remainingForFreeDelivery > 0 ? (
              <span className="text-[#D6E0D8]">
                Add <span className="text-[#FFC900] font-black">{formatINR(remainingForFreeDelivery)}</span> more for{" "}
                <span className="text-[#00C853]">FREE delivery</span>
              </span>
            ) : (
              <span className="text-[#00C853] inline-flex items-center gap-1 font-black">
                <Sparkles className="w-3 h-3" /> FREE delivery unlocked!
              </span>
            )}
            <span className="text-[#8E9B91]">{freeDeliveryPct}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#222923] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#FFC900] to-[#00C853] transition-all duration-500"
              style={{ width: `${freeDeliveryPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Roomy Scrollable Items List (ZERO clipping!) */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 space-y-2.5">
        {error && (
          <div className="px-3 py-2 rounded-xl bg-red-500/15 border-2 border-red-500/40 text-red-200 text-xs font-semibold flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {items.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-6 space-y-4">
            <div className="grid grid-cols-2 gap-2.5 w-44">
              <img
                src="/images/north-indian.jpg"
                alt=""
                className="w-full h-18 object-cover rounded-2xl border-2 border-[#2A322B] -rotate-3 shadow-lg"
              />
              <img
                src="/images/south-indian.jpg"
                alt=""
                className="w-full h-18 object-cover rounded-2xl border-2 border-[#2A322B] rotate-3 shadow-lg"
              />
              <img
                src="/images/street-food.jpg"
                alt=""
                className="w-full h-18 object-cover rounded-2xl border-2 border-[#2A322B] rotate-2 shadow-lg"
              />
              <img
                src="/images/desserts.jpg"
                alt=""
                className="w-full h-18 object-cover rounded-2xl border-2 border-[#2A322B] -rotate-2 shadow-lg"
              />
            </div>
            <div>
              <p className="font-display text-lg font-extrabold text-[#FFF7E6]">
                Your bag is hungry!
              </p>
              <p className="text-xs text-[#95A498] mt-1 max-w-[220px]">
                Tap any dish in Explore or ask Genie — items will pop right in here.
              </p>
            </div>
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.dish_id}
              className="animate-item-in p-3 rounded-2xl border-2 border-[#2A332B] hover:border-[#FFC900]/60 bg-[#1B201C] transition flex gap-3 items-start"
            >
              <img
                src={getDishImage(item.dish_name)}
                alt={item.dish_name}
                className="w-16 h-16 rounded-2xl object-cover shrink-0 ring-2 ring-[#FFC900]/50"
              />

              <div className="flex-1 min-w-0">
                {/* Full dish name wraps cleanly up to 2 lines — NO ugly clipping */}
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-sm font-extrabold text-[#FFF7E6] leading-snug line-clamp-2">
                    {item.dish_name}
                  </h3>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => updateQty(item.dish_id, 0)}
                    aria-label={`Remove ${item.dish_name}`}
                    className="p-1 rounded-lg text-[#6F7E73] hover:text-red-400 hover:bg-red-500/10 shrink-0 cursor-pointer transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-[11px] font-semibold text-[#9EB0A2] mt-0.5 line-clamp-1">
                  {item.restaurant_name} · {formatINR(item.unit_price)} each
                </p>

                <div className="flex items-center justify-between gap-2 mt-2.5 flex-wrap">
                  <span className="inline-flex items-center gap-1 text-[10px] font-black text-[#00C853] bg-[#00C853]/12 px-2 py-0.5 rounded-full">
                    <ShieldCheck className="w-3 h-3" /> Safe for {user.diet}
                  </span>

                  <div className="flex items-center gap-2 ml-auto">
                    <span className="font-display text-sm font-extrabold text-[#FFC900]">
                      {formatINR(item.line_total)}
                    </span>
                    <div className="inline-flex items-center gap-1 bg-[#0B0D0B] border-2 border-[#313B32] rounded-xl px-1 py-0.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => updateQty(item.dish_id, item.quantity - 1)}
                        className="p-1 text-[#C8D4CA] hover:text-[#FFC900] cursor-pointer"
                      >
                        <Minus className="w-3 h-3 stroke-[3]" />
                      </button>
                      <span className="text-xs font-black min-w-[20px] text-center text-[#FFF7E6]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => updateQty(item.dish_id, item.quantity + 1)}
                        className="p-1 text-[#C8D4CA] hover:text-[#FFC900] cursor-pointer"
                      >
                        <Plus className="w-3 h-3 stroke-[3]" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Gourmet Ticket Footer */}
      {items.length > 0 && cart && (
        <div className="p-3.5 border-t-2 border-[#232A24] bg-[#0F1210] space-y-2.5 shrink-0">
          {/* Compact Budget Bar */}
          <div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-[#9EB0A2] font-bold">Profile budget</span>
              <span
                className={`font-black ${
                  cart.high_value_order
                    ? "text-red-400"
                    : cart.exceeds_default_budget
                    ? "text-[#FF5E1A]"
                    : "text-[#00C853]"
                }`}
              >
                {formatINR(cart.total)} / {formatINR(cart.default_budget)}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#222923] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  cart.high_value_order
                    ? "bg-red-500"
                    : cart.exceeds_default_budget
                    ? "bg-[#FF5E1A]"
                    : "bg-[#00C853]"
                }`}
                style={{ width: `${budgetPct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1 text-[11px] text-[#9EB0A2] font-semibold">
            <span>Sub {formatINR(cart.subtotal)}</span>
            <span className="text-center">
              Del{" "}
              <strong className={cart.delivery_fee === 0 ? "text-[#00C853]" : "text-[#FFF7E6]"}>
                {cart.delivery_fee === 0 ? "FREE" : formatINR(cart.delivery_fee)}
              </strong>
            </span>
            <span className="text-right">GST {formatINR(cart.tax)}</span>
          </div>

          <div className="ticket-divider pt-2 flex items-center justify-between">
            <div>
              <div className="font-display text-lg font-extrabold text-[#FFF7E6] leading-none">
                {formatINR(cart.total)}
              </div>
              <div className="text-[10px] text-[#8E9B91] flex items-center gap-1 mt-0.5 line-clamp-1">
                <MapPin className="w-3 h-3 text-[#00C853] shrink-0" />
                <span className="truncate max-w-[165px]">{user.address}</span>
              </div>
            </div>

            {!preview ? (
              <button
                type="button"
                disabled={busy}
                onClick={handlePreview}
                className="px-4 py-2.5 rounded-2xl bg-[#FFC900] hover:bg-[#FFD83B] text-[#0B0D0B] font-display text-sm font-extrabold border-2 border-[#0B0D0B] chunky-btn flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                Review →
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="px-2.5 py-1 rounded-lg bg-[#1F2520] text-[10px] font-bold text-[#9EB0A2] hover:text-white cursor-pointer"
              >
                Edit
              </button>
            )}
          </div>

          {preview && (
            <div className="space-y-2 p-3 rounded-2xl bg-[#182019] border-2 border-[#FFC900]">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-black text-[#FFF7E6]">Ready to fire!</span>
                <span className="inline-flex items-center gap-1 text-[#FFC900] font-bold">
                  <Clock className="w-3 h-3" /> {preview.eta_minutes}m
                </span>
              </div>
              {preview.high_value_required && (
                <label className="flex items-start gap-2 p-2 rounded-xl bg-[#FF5E1A]/15 border border-[#FF5E1A]/60 text-[11px] text-[#FFD9C7] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={highValueAck}
                    onChange={(e) => setHighValueAck(e.target.checked)}
                    className="mt-0.5 accent-[#FFC900]"
                  />
                  <span>
                    <strong>Big feast (&gt;₹2,000):</strong> Confirm placing {formatINR(preview.total)}.
                  </span>
                </label>
              )}
              <button
                type="button"
                disabled={busy || (preview.high_value_required && !highValueAck)}
                onClick={handleConfirmOrder}
                className="w-full py-2.5 rounded-xl bg-[#00C853] hover:bg-[#00DF5E] text-[#0B0D0B] font-display text-sm font-extrabold border-2 border-[#0B0D0B] chunky-btn flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                Place Order · {formatINR(preview.total)}
              </button>
            </div>
          )}
        </div>
      )}

      {inviteOpen && groupLink && groupCode && (
        <GroupInvitePopup
          groupCode={groupCode}
          groupLink={groupLink}
          hostName={user.name}
          onClose={() => setInviteOpen(false)}
          onPullItems={async () => {
            await handleMergeGroup();
            setInviteOpen(false);
          }}
        />
      )}
    </aside>
  );
}
