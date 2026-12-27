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

  const emptyPhotos = [
    safeDishes[0] ? getDishImage(safeDishes[0].name, safeDishes[0].cuisine) : "/images/north-indian.jpg",
    "/images/south-indian.jpg",
    "/images/street-food.jpg",
    "/images/desserts.jpg",
  ];

  return (
    <aside
      key={shakeKey > 0 ? `bag-${shakeKey}` : "bag-static"}
      className={`h-full flex flex-col bg-[#FFFFFF] overflow-hidden ${
        isDrawer
          ? "w-full border-l-[4px] border-[#11110F]"
          : "rounded-3xl comic-heavy comic-shadow"
      }`}
    >
      {/* Header */}
      <div className="px-4 sm:px-5 py-3 bg-[#FFC521] border-b-[3px] border-[#11110F] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-[#FFFAF0] comic-border text-[#11110F] flex items-center justify-center">
            <ShoppingBag className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div>
            <h2 className="font-display text-base text-[#11110F] leading-none">Your Bag</h2>
            <p className="font-mono-num text-[11px] font-bold text-[#11110F]/80 mt-0.5">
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
              className="px-2.5 py-1 rounded-full bg-[#FFFAF0] hover:bg-[#FE1701] hover:text-[#FFFAF0] border-2 border-[#11110F] text-[11px] font-extrabold text-[#11110F] cursor-pointer transition"
            >
              Clear
            </button>
          )}
          {!isDrawer && onExpandFull && (
            <button
              type="button"
              onClick={onExpandFull}
              aria-label="Expand full bag drawer"
              className="p-2 rounded-full bg-[#FFFAF0] hover:bg-[#11110F] text-[#11110F] hover:text-[#FFFAF0] border-2 border-[#11110F] cursor-pointer transition"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
          {isDrawer && onCloseDrawer && (
            <button
              type="button"
              onClick={onCloseDrawer}
              aria-label="Close bag drawer"
              className="p-2 rounded-full bg-[#FFFAF0] hover:bg-[#FE1701] text-[#11110F] hover:text-[#FFFAF0] border-2 border-[#11110F] cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Watch Party / Group Order bar */}
      <div className="px-4 py-2.5 border-b-[3px] border-[#11110F] bg-[#FFFAF0] shrink-0">
        {!groupLink ? (
          <button
            type="button"
            disabled={busy}
            onClick={handleCreateGroup}
            className="w-full py-2 rounded-full border-2 border-dashed border-[#11110F] bg-[#FFF5E2] hover:bg-[#FF6500] hover:text-[#FFFAF0] hover:border-solid text-xs font-extrabold text-[#11110F] inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
          >
            <Users className="w-3.5 h-3.5" /> Start watch party (group order)
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="flex-1 py-1.5 rounded-full bg-[#FE1701] border-2 border-[#11110F] text-xs font-extrabold text-[#FFFAF0] cursor-pointer shadow-[2px_2px_0_#11110F]"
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
              className="p-2 rounded-full bg-[#FFC521] border-2 border-[#11110F] text-[#11110F] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleMergeGroup}
              className="px-3 py-1.5 rounded-full bg-[#5AC52F] border-2 border-[#11110F] text-[#11110F] text-xs font-extrabold cursor-pointer"
            >
              Pull
            </button>
          </div>
        )}
      </div>

      {/* Free Delivery Progress */}
      {items.length > 0 && cart && (
        <div className="px-4 py-2.5 bg-[#E7F9E0] border-b-2 border-[#11110F] shrink-0">
          <div className="flex justify-between text-[11px] font-extrabold mb-1.5">
            {remaining > 0 ? (
              <span className="text-[#11110F]">
                Add <strong className="text-[#E23744]">{formatINR(remaining)}</strong> more for free delivery
              </span>
            ) : (
              <span className="text-[#0F8A3B] inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Free delivery unlocked!
              </span>
            )}
            <span className="font-mono-num text-[#11110F]">{freePct}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[#FFFFFF] border-2 border-[#11110F] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#5AC52F] transition-all duration-500"
              style={{ width: `${freePct}%` }}
            />
          </div>
        </div>
      )}

      {/* Roomy Items List */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-3 bg-[#FFFAF0]">
        {error && (
          <div className="p-3 rounded-2xl bg-[#FFE5E5] border-2 border-[#11110F] text-[#B31924] text-xs font-extrabold flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#FE1701]" />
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
                  className={`w-full h-18 object-cover rounded-2xl comic-border shadow-[3px_3px_0_#11110F] ${
                    i % 2 === 0 ? "-rotate-3" : "rotate-3"
                  }`}
                />
              ))}
            </div>
            <div>
              <p className="font-display text-lg text-[#11110F]">Your bag is empty!</p>
              <p className="text-xs font-medium text-[#5A5344] mt-1 max-w-[220px] leading-relaxed">
                Tap ADD+ on any dish or tell Genie what you&apos;re craving tonight.
              </p>
            </div>
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.dish_id}
              className="p-3 rounded-2xl bg-[#FFFFFF] comic-border comic-shadow-sm flex gap-3 items-start"
            >
              <img
                src={getDishImage(item.dish_name)}
                alt={item.dish_name}
                className="w-16 h-16 rounded-xl object-cover shrink-0 border-2 border-[#11110F]"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-extrabold leading-snug text-[#11110F] line-clamp-2">
                    {item.dish_name}
                  </h3>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => updateQty(item.dish_id, 0)}
                    aria-label={`Remove ${item.dish_name}`}
                    className="p-1 rounded-lg text-[#5A5344] hover:text-[#FE1701] hover:bg-[#FFE5E5] shrink-0 cursor-pointer transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-xs font-semibold text-[#5A5344] mt-0.5">{item.restaurant_name}</p>

                <div className="flex items-center justify-between gap-2 mt-2.5 flex-wrap">
                  <span className="font-mono-num text-sm font-extrabold text-[#11110F]">
                    {formatINR(item.line_total)}
                  </span>

                  {/* Zomato-style crisp red stepper */}
                  <div className="inline-flex items-center gap-1 rounded-full bg-[#FFF0EE] border-2 border-[#11110F] px-1 py-0.5 shadow-[2px_2px_0_#11110F]">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => updateQty(item.dish_id, item.quantity - 1)}
                      aria-label={`Decrease quantity of ${item.dish_name}`}
                      className="p-1 rounded-full text-[#E23744] hover:bg-[#E23744] hover:text-white cursor-pointer transition"
                    >
                      <Minus className="w-3 h-3 stroke-[3]" />
                    </button>
                    <span className="font-mono-num text-xs font-extrabold min-w-[20px] text-center text-[#11110F]">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => updateQty(item.dish_id, item.quantity + 1)}
                      aria-label={`Increase quantity of ${item.dish_name}`}
                      className="p-1 rounded-full text-[#E23744] hover:bg-[#E23744] hover:text-white cursor-pointer transition"
                    >
                      <Plus className="w-3 h-3 stroke-[3]" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Totals & End-Credits Checkout */}
      {items.length > 0 && cart && (
        <div className="p-4 border-t-[3px] border-[#11110F] bg-[#FFFFFF] space-y-3 shrink-0">
          <div>
            <div className="flex justify-between text-[11px] font-extrabold mb-1">
              <span className="text-[#5A5344]">Profile budget</span>
              <span
                className={`font-mono-num ${
                  cart.high_value_order
                    ? "text-[#FE1701]"
                    : cart.exceeds_default_budget
                    ? "text-[#FF6500]"
                    : "text-[#0F8A3B]"
                }`}
              >
                {formatINR(cart.total)} / {formatINR(cart.default_budget)}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#F3EAD6] border-2 border-[#11110F] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  cart.high_value_order
                    ? "bg-[#FE1701]"
                    : cart.exceeds_default_budget
                    ? "bg-[#FF6500]"
                    : "bg-[#5AC52F]"
                }`}
                style={{ width: `${budgetPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-0.5">
            <div>
              <div className="font-mono-num text-xl font-extrabold text-[#11110F]">
                {formatINR(cart.total)}
              </div>
              <div className="text-[11px] font-bold text-[#5A5344] flex items-center gap-1 max-w-[185px] truncate">
                <MapPin className="w-3 h-3 text-[#FF6500] shrink-0" />
                {user.address}
              </div>
            </div>

            {!preview ? (
              <button
                type="button"
                disabled={busy}
                onClick={handlePreview}
                className="pal-btn px-5 py-2.5 rounded-full bg-[#FF6500] text-[#FFFAF0] font-extrabold text-sm cursor-pointer disabled:opacity-50"
              >
                {busy ? "Loading..." : "Review →"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="px-3.5 py-1.5 rounded-full bg-[#F3EAD6] border-2 border-[#11110F] text-xs font-extrabold text-[#11110F] cursor-pointer"
              >
                Edit
              </button>
            )}
          </div>

          {preview && (
            <div className="animate-credits-roll p-4 rounded-2xl bg-[#FFFAF0] comic-border comic-shadow-sm space-y-2.5 text-xs">
              <div className="text-center border-b-2 border-dashed border-[#11110F]/30 pb-2">
                <div className="font-hand text-base font-bold text-[#FF6500] leading-none">
                  Final cut
                </div>
                <div className="font-display text-base text-[#11110F]">Order Summary</div>
              </div>
              <div className="space-y-1 font-mono-num text-[11px] font-bold text-[#11110F]">
                <div className="flex justify-between">
                  <span className="text-[#5A5344]">Subtotal</span>
                  <span>{formatINR(preview.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5A5344]">Delivery</span>
                  <span className={preview.delivery_fee === 0 ? "text-[#0F8A3B]" : ""}>
                    {preview.delivery_fee === 0 ? "FREE" : formatINR(preview.delivery_fee)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5A5344]">GST (5%)</span>
                  <span>{formatINR(preview.tax)}</span>
                </div>
                <div className="flex justify-between text-[#FF6500] font-extrabold pt-1 border-t-2 border-dashed border-[#11110F]/30">
                  <span>ETA</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {preview.eta_minutes}m
                  </span>
                </div>
              </div>

              {preview.high_value_required && (
                <label className="flex items-start gap-2 p-2.5 rounded-xl bg-[#FFF3CD] border-2 border-[#11110F] text-[11px] font-bold text-[#11110F] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={highValueAck}
                    onChange={(e) => setHighValueAck(e.target.checked)}
                    className="mt-0.5 accent-[#FE1701]"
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
                className="pal-btn w-full py-3 rounded-full bg-[#5AC52F] text-[#11110F] font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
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
