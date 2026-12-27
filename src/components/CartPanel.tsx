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
  safeDishes?: { id: string; name: string; cuisine: string }[];
  onCartUpdated: (cart: CartSummary) => void;
  onOrderPlaced: (order: OrderRecord) => void;
  isDrawer?: boolean;
  onCloseDrawer?: () => void;
  onExpandFull?: () => void;
  shakeKey?: number;
}

export default function CartPanel({
  user,
  cart,
  safeDishes = [],
  onCartUpdated,
  onOrderPlaced,
  isDrawer = false,
  onCloseDrawer,
  onExpandFull,
  shakeKey = 0,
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
      if (!res.ok) setError(data.error || "Could not update bag.");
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
        setError(data.error || "Cannot preview order.");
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
          title: `${user.name.split(" ")[0]}'s Watch Party`,
          diet_filter: user.diet === "veg" || user.diet === "jain" ? user.diet : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not start group order.");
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
        setError(data.error || "Merge failed.");
        return;
      }
      onCartUpdated(data.cart);
      if (data.blocked?.length > 0) {
        setError(`Added ${data.added.length} item(s). Skipped ${data.blocked.length} unsafe item(s).`);
      }
    } finally {
      setBusy(false);
    }
  }

  const items = cart?.items ?? [];
  const freeThreshold = 199;
  const remaining = Math.max(0, freeThreshold - (cart?.subtotal ?? 0));
  const freePct = Math.min(100, Math.round(((cart?.subtotal ?? 0) / freeThreshold) * 100));
  const budgetPct =
    cart && cart.default_budget > 0
      ? Math.min(100, Math.round((cart.total / cart.default_budget) * 100))
      : 0;

  // Distinct collage photos for warm inviting empty bag state
  const emptyPhotos = [
    safeDishes[0] ? getDishImage(safeDishes[0].name, safeDishes[0].cuisine) : "/images/north-indian.jpg",
    "/images/south-indian.jpg",
    "/images/street-food.jpg",
    "/images/desserts.jpg",
  ];

  return (
    <aside
      key={shakeKey > 0 ? `bag-${shakeKey}` : "bag-static"}
      className={`h-full flex flex-col bg-[#171513]/95 overflow-hidden ${
        shakeKey > 0 ? "animate-camera-shake" : ""
      } ${
        isDrawer
          ? "w-full border-l border-white/10"
          : "rounded-3xl border border-white/[0.09] shadow-2xl"
      }`}
    >
      {/* Header */}
      <div className="px-5 py-3.5 bg-[#141210] border-b border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-[#FFD13B]/15 text-[#FFD13B] flex items-center justify-center">
            <ShoppingBag className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-display text-base text-[#FFF7EA] leading-none">Your Bag</h2>
            <p className="font-mono-num text-[11px] text-[#C9BFA9] mt-0.5">
              {cart?.item_count ?? 0} item{(cart?.item_count ?? 0) === 1 ? "" : "s"}
              {cart && cart.eta_minutes > 0 ? ` · ${cart.eta_minutes}m` : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {items.length > 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={clearAll}
              className="px-2.5 py-1 rounded-full bg-white/[0.06] hover:bg-red-500/20 text-[11px] font-semibold text-[#C9BFA9] hover:text-red-300 cursor-pointer transition"
            >
              Clear
            </button>
          )}
          {!isDrawer && onExpandFull && (
            <button
              type="button"
              onClick={onExpandFull}
              aria-label="Expand full bag drawer"
              className="p-2 rounded-full bg-white/[0.06] hover:bg-[#FFD13B] text-[#C9BFA9] hover:text-[#0D0C0B] cursor-pointer transition"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
          {isDrawer && onCloseDrawer && (
            <button
              type="button"
              onClick={onCloseDrawer}
              aria-label="Close bag drawer"
              className="p-2 rounded-full bg-white/[0.06] hover:bg-[#FFD13B] text-[#FFF7EA] hover:text-[#0D0C0B] cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Group Order button */}
      <div className="px-4 py-2.5 border-b border-white/[0.06] bg-[#191614] shrink-0">
        {!groupLink ? (
          <button
            type="button"
            disabled={busy}
            onClick={handleCreateGroup}
            className="w-full py-2 rounded-2xl border border-dashed border-[#FFD13B]/40 hover:border-[#FFD13B] hover:bg-[#FFD13B]/10 text-xs font-semibold text-[#FFD13B] inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
          >
            <Users className="w-3.5 h-3.5" /> Start watch party (group order)
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="flex-1 py-1.5 rounded-xl bg-gradient-to-r from-[#7C0D20] to-[#A3142C] text-xs font-bold text-[#FFF7EA] cursor-pointer shadow"
            >
              Party {groupCode} · Invite
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(groupLink);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              aria-label="Copy watch party link"
              className="p-2 rounded-xl bg-white/[0.08] text-[#FFD13B] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleMergeGroup}
              className="px-3 py-1.5 rounded-xl bg-[#22D36B] text-[#0D0C0B] text-xs font-bold cursor-pointer"
            >
              Pull
            </button>
          </div>
        )}
      </div>

      {/* Free Delivery Progress */}
      {items.length > 0 && cart && (
        <div className="px-4 py-2.5 bg-[#141210] border-b border-white/[0.06] shrink-0">
          <div className="flex justify-between text-[11px] font-semibold mb-1.5">
            {remaining > 0 ? (
              <span className="text-[#C9BFA9]">
                Add <strong className="text-[#FFD13B]">{formatINR(remaining)}</strong> more for free delivery
              </span>
            ) : (
              <span className="text-[#22D36B] inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Free delivery unlocked!
              </span>
            )}
            <span className="font-mono-num text-[#B8AE9A]">{freePct}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#FFD13B] to-[#22D36B] transition-all duration-500"
              style={{ width: `${freePct}%` }}
            />
          </div>
        </div>
      )}

      {/* Roomy Items List */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-3">
        {error && (
          <div className="p-3 rounded-2xl bg-[#2C1614] border border-[#FF5722]/40 text-[#FFD6CC] text-xs font-medium flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#FF5722]" />
            <span>{error}</span>
          </div>
        )}

        {items.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-6 px-4 space-y-5">
            <div className="grid grid-cols-2 gap-2.5 w-44">
              {emptyPhotos.map((src, i) => (
                <img
                  key={`${src}-${i}`}
                  src={src}
                  alt=""
                  className={`w-full h-18 object-cover rounded-2xl border border-white/10 shadow-lg ${
                    i % 2 === 0 ? "-rotate-2" : "rotate-2"
                  }`}
                />
              ))}
            </div>
            <div>
              <p className="font-display text-lg text-[#FFF7EA]">Your bag is empty</p>
              <p className="text-xs text-[#C9BFA9] mt-1 max-w-[220px] leading-relaxed">
                Pick a dish from the menu or tell Genie what you&apos;re craving tonight.
              </p>
            </div>
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.dish_id}
              className="p-3 rounded-2xl bg-[#1E1B18] border border-white/[0.08] hover:border-[#FFD13B]/40 flex gap-3 items-start transition shadow-md"
            >
              <img
                src={getDishImage(item.dish_name)}
                alt={item.dish_name}
                className="w-16 h-16 rounded-xl object-cover shrink-0 ring-1 ring-white/10"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold leading-snug text-[#FFF7EA] line-clamp-2">
                    {item.dish_name}
                  </h3>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => updateQty(item.dish_id, 0)}
                    aria-label={`Remove ${item.dish_name}`}
                    className="p-1 rounded-lg text-[#9D9380] hover:text-red-400 hover:bg-red-500/10 shrink-0 cursor-pointer transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-xs text-[#C9BFA9] mt-0.5">{item.restaurant_name}</p>

                <div className="flex items-center justify-between gap-2 mt-2.5 flex-wrap">
                  <span className="font-mono-num text-sm font-bold text-[#FFD13B]">
                    {formatINR(item.line_total)}
                  </span>

                  <div className="inline-flex items-center gap-1 rounded-full bg-[#12100E] border border-white/10 px-1 py-0.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => updateQty(item.dish_id, item.quantity - 1)}
                      aria-label={`Decrease quantity of ${item.dish_name}`}
                      className="p-1 rounded-full text-[#C9BFA9] hover:text-[#FFD13B] cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="font-mono-num text-xs font-bold min-w-[20px] text-center">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => updateQty(item.dish_id, item.quantity + 1)}
                      aria-label={`Increase quantity of ${item.dish_name}`}
                      className="p-1 rounded-full text-[#C9BFA9] hover:text-[#FFD13B] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Totals & Checkout */}
      {items.length > 0 && cart && (
        <div className="p-4 border-t border-white/[0.08] bg-[#141210] space-y-3 shrink-0">
          <div>
            <div className="flex justify-between text-[11px] font-semibold mb-1">
              <span className="text-[#C9BFA9]">Profile budget</span>
              <span
                className={`font-mono-num ${
                  cart.high_value_order
                    ? "text-red-400"
                    : cart.exceeds_default_budget
                    ? "text-[#FF5722]"
                    : "text-[#22D36B]"
                }`}
              >
                {formatINR(cart.total)} / {formatINR(cart.default_budget)}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  cart.high_value_order
                    ? "bg-red-500"
                    : cart.exceeds_default_budget
                    ? "bg-[#FF5722]"
                    : "bg-[#22D36B]"
                }`}
                style={{ width: `${budgetPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-0.5">
            <div>
              <div className="font-mono-num text-xl font-bold text-[#FFD13B]">
                {formatINR(cart.total)}
              </div>
              <div className="text-[11px] text-[#C9BFA9] flex items-center gap-1 max-w-[185px] truncate">
                <MapPin className="w-3 h-3 text-[#22D36B] shrink-0" />
                {user.address}
              </div>
            </div>

            {!preview ? (
              <button
                type="button"
                disabled={busy}
                onClick={handlePreview}
                className="px-5 py-2.5 rounded-2xl bg-[#FFD13B] hover:bg-[#FFE066] text-[#0D0C0B] font-bold text-sm btn-hard cursor-pointer disabled:opacity-50"
              >
                {busy ? "Loading..." : "Review →"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="px-3 py-1 rounded-full bg-white/[0.08] text-xs font-semibold text-[#C9BFA9] hover:text-white cursor-pointer"
              >
                Edit
              </button>
            )}
          </div>

          {preview && (
            <div className="animate-credits-roll p-4 rounded-2xl bg-gradient-to-br from-[#231F19] to-[#16211B] border border-[#FFD13B]/40 space-y-2.5 text-xs shadow-lg">
              <div className="text-center border-b border-white/10 pb-2">
                <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#FFD13B]">
                  Final cut
                </div>
                <div className="font-display text-base text-[#FFF7EA]">Order Summary</div>
              </div>
              <div className="space-y-1 font-mono-num text-[11px]">
                <div className="flex justify-between">
                  <span className="text-[#C9BFA9]">Subtotal</span>
                  <span>{formatINR(preview.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#C9BFA9]">Delivery</span>
                  <span>{preview.delivery_fee === 0 ? "FREE" : formatINR(preview.delivery_fee)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#C9BFA9]">GST (5%)</span>
                  <span>{formatINR(preview.tax)}</span>
                </div>
                <div className="flex justify-between text-[#FFD13B] font-bold pt-1 border-t border-white/10">
                  <span>ETA</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {preview.eta_minutes}m
                  </span>
                </div>
              </div>

              {preview.high_value_required && (
                <label className="flex items-start gap-2 p-2.5 rounded-xl bg-[#FF5722]/15 border border-[#FF5722]/40 text-[11px] text-[#FFE0D4] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={highValueAck}
                    onChange={(e) => setHighValueAck(e.target.checked)}
                    className="mt-0.5 accent-[#FFD13B]"
                  />
                  <span>
                    Over ₹2,000 check: I confirm placing this {formatINR(preview.total)} order.
                  </span>
                </label>
              )}

              <button
                type="button"
                disabled={busy || (preview.high_value_required && !highValueAck)}
                onClick={handleConfirmOrder}
                className="w-full py-3 rounded-xl bg-[#22D36B] hover:bg-[#3CE080] text-[#0D0C0B] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-lg shadow-[#22D36B]/20 transition"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                Place order · {formatINR(preview.total)}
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
