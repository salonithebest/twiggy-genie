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
  shakeKey?: number;
}

export default function CartPanel({
  user,
  cart,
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
        setError(data.error || "Could not start watch party.");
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

  return (
    <aside
      key={shakeKey > 0 ? `bag-${shakeKey}` : "bag-static"}
      className={`h-full flex flex-col bg-[#12171A] overflow-hidden ${
        shakeKey > 0 ? "animate-camera-shake" : ""
      } ${
        isDrawer ? "w-full border-l-2 border-[#FFD60A]" : "border-2 border-[#2A3136] shadow-hard"
      }`}
    >
      {/* Header */}
      <div className="px-4 py-3 bg-[#0A0A0A] border-b-2 border-[#2A3136] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-[#FFD60A] text-[#0A0A0A] border-2 border-[#0A0A0A] flex items-center justify-center">
            <ShoppingBag className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-display text-lg text-[#FFF4E0] leading-none">YOUR BAG</h2>
            <p className="font-mono-num text-[11px] text-[#D1C4AC]">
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
              className="px-2 py-1 bg-[#1C2328] hover:bg-[#FF2D2D] text-[#FFF4E0] hover:text-[#0A0A0A] font-mono-num text-[10px] font-bold uppercase cursor-pointer"
            >
              Clear
            </button>
          )}
          {!isDrawer && onExpandFull && (
            <button
              type="button"
              onClick={onExpandFull}
              aria-label="Expand full bag drawer"
              className="p-1.5 bg-[#1C2328] hover:bg-[#FFD60A] text-[#FFF4E0] hover:text-[#0A0A0A] border border-[#2A3136] cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
          {isDrawer && onCloseDrawer && (
            <button
              type="button"
              onClick={onCloseDrawer}
              aria-label="Close bag drawer"
              className="p-1.5 bg-[#1C2328] hover:bg-[#FFD60A] text-[#FFF4E0] hover:text-[#0A0A0A] border border-[#2A3136] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Watch Party strip */}
      <div className="px-4 py-2 bg-[#072128] border-b border-[#2A3136] shrink-0">
        {!groupLink ? (
          <button
            type="button"
            disabled={busy}
            onClick={handleCreateGroup}
            className="w-full py-1.5 bg-[#0A0A0A] hover:bg-[#FFD60A] text-[#FFF4E0] hover:text-[#0A0A0A] border-2 border-[#FFD60A] font-mono-num text-[11px] font-bold uppercase inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
          >
            <Users className="w-3.5 h-3.5" /> Start watch party (group order)
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="flex-1 py-1.5 bg-[#FF4D12] text-[#0A0A0A] font-mono-num text-[11px] font-bold uppercase cursor-pointer"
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
              className="p-1.5 bg-[#0A0A0A] text-[#FFD60A] border border-[#FFD60A] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleMergeGroup}
              className="px-2.5 py-1.5 bg-[#C8FF00] text-[#0A0A0A] font-mono-num text-[11px] font-bold uppercase cursor-pointer"
            >
              Pull
            </button>
          </div>
        )}
      </div>

      {/* Free Delivery Progress */}
      {items.length > 0 && cart && (
        <div className="px-4 py-2 bg-[#0A0A0A] border-b border-[#2A3136] shrink-0">
          <div className="flex justify-between font-mono-num text-[10px] font-bold uppercase mb-1">
            {remaining > 0 ? (
              <span className="text-[#D1C4AC]">
                Add <strong className="text-[#FFD60A]">{formatINR(remaining)}</strong> for free delivery
              </span>
            ) : (
              <span className="text-[#C8FF00]">Free delivery unlocked</span>
            )}
            <span className="text-[#D1C4AC]">{freePct}%</span>
          </div>
          <div className="h-1.5 w-full bg-[#2A3136]">
            <div
              className="h-full bg-[#C8FF00] transition-all duration-300"
              style={{ width: `${freePct}%` }}
            />
          </div>
        </div>
      )}

      {/* Roomy Items List (no truncated dish names!) */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 space-y-2.5">
        {error && (
          <div className="p-2.5 bg-[#2B0C0C] border-2 border-[#FF2D2D] text-[#FFD6D6] text-xs font-bold flex items-start gap-2 animate-camera-shake">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#FF2D2D]" />
            <span>{error}</span>
          </div>
        )}

        {items.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-8 px-4 space-y-3">
            <div className="font-mono-num text-[10px] uppercase px-2 py-0.5 bg-[#2A3136] text-[#FFD60A]">
              reel empty
            </div>
            <p className="font-display text-2xl text-[#FFF4E0] leading-tight">
              scene not found. try a different craving.
            </p>
            <p className="text-xs text-[#D1C4AC]">
              Add a dish from the menu rail or ask Genie in chat.
            </p>
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.dish_id}
              className="p-3 bg-[#0A0A0A] border-2 border-[#2A3136] hover:border-[#FFD60A] flex gap-3 items-start shadow-hard"
            >
              <img
                src={getDishImage(item.dish_name)}
                alt={item.dish_name}
                className="w-16 h-16 object-cover shrink-0 border border-[#FFD60A]"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-base leading-tight text-[#FFF4E0] line-clamp-2">
                    {item.dish_name}
                  </h3>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => updateQty(item.dish_id, 0)}
                    aria-label={`Remove ${item.dish_name}`}
                    className="p-1 text-[#D1C4AC] hover:text-[#FF2D2D] shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-xs text-[#D1C4AC] mt-0.5">{item.restaurant_name}</p>

                <div className="flex items-center justify-between gap-2 mt-2 flex-wrap">
                  <span className="font-mono-num text-sm font-bold text-[#FFD60A]">
                    {formatINR(item.line_total)}
                  </span>

                  <div className="inline-flex items-center border-2 border-[#2A3136] bg-[#12171A]">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => updateQty(item.dish_id, item.quantity - 1)}
                      aria-label={`Decrease quantity of ${item.dish_name}`}
                      className="p-1.5 text-[#FFF4E0] hover:bg-[#FFD60A] hover:text-[#0A0A0A] cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="font-mono-num text-xs font-bold min-w-[24px] text-center">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => updateQty(item.dish_id, item.quantity + 1)}
                      aria-label={`Increase quantity of ${item.dish_name}`}
                      className="p-1.5 text-[#FFF4E0] hover:bg-[#FFD60A] hover:text-[#0A0A0A] cursor-pointer"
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

      {/* Footer & End Credits Checkout */}
      {items.length > 0 && cart && (
        <div className="p-4 border-t-2 border-[#2A3136] bg-[#0A0A0A] space-y-2.5 shrink-0">
          <div>
            <div className="flex justify-between font-mono-num text-[10px] font-bold uppercase mb-1">
              <span className="text-[#D1C4AC]">Budget</span>
              <span
                className={
                  cart.high_value_order
                    ? "text-[#FF4D12]"
                    : cart.exceeds_default_budget
                    ? "text-[#FFD60A]"
                    : "text-[#C8FF00]"
                }
              >
                {formatINR(cart.total)} / {formatINR(cart.default_budget)}
              </span>
            </div>
            <div className="h-2 w-full bg-[#1C2328] border border-[#2A3136]">
              <div
                className={`h-full transition-all duration-300 ${
                  cart.high_value_order
                    ? "bg-[#FF2D2D]"
                    : cart.exceeds_default_budget
                    ? "bg-[#FF4D12]"
                    : "bg-[#C8FF00]"
                }`}
                style={{ width: `${budgetPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <div>
              <div className="font-mono-num text-xl font-bold text-[#FFD60A]">
                {formatINR(cart.total)}
              </div>
              <div className="text-[11px] text-[#D1C4AC] flex items-center gap-1 max-w-[190px] truncate">
                <MapPin className="w-3 h-3 text-[#C8FF00] shrink-0" />
                {user.address}
              </div>
            </div>

            {!preview ? (
              <button
                type="button"
                disabled={busy}
                onClick={handlePreview}
                className="px-4 py-2.5 bg-[#FFD60A] hover:bg-[#FF4D12] text-[#0A0A0A] font-display text-lg btn-hard cursor-pointer disabled:opacity-50"
              >
                {busy ? "Loading..." : "Roll credits"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="px-2.5 py-1 bg-[#1C2328] border border-[#2A3136] text-xs font-bold cursor-pointer"
              >
                Back
              </button>
            )}
          </div>

          {/* SCENE 8: END CREDITS CHECKOUT */}
          {preview && (
            <div className="animate-credits-roll p-3.5 bg-[#072128] border-2 border-[#FFD60A] space-y-2 text-xs">
              <div className="text-center border-b border-[#FFD60A]/40 pb-2">
                <div className="font-mono-num text-[10px] uppercase tracking-[0.3em] text-[#FFD60A]">
                  end credits
                </div>
                <div className="font-display text-xl text-[#FFF4E0]">ORDER SUMMARY</div>
              </div>
              <div className="space-y-1 font-mono-num text-[11px]">
                <div className="flex justify-between">
                  <span className="text-[#D1C4AC]">Starring</span>
                  <span>{cart.item_count} dish(es)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#D1C4AC]">Subtotal</span>
                  <span>{formatINR(preview.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#D1C4AC]">Delivery</span>
                  <span>{preview.delivery_fee === 0 ? "FREE" : formatINR(preview.delivery_fee)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#D1C4AC]">Tax (5%)</span>
                  <span>{formatINR(preview.tax)}</span>
                </div>
                <div className="flex justify-between text-[#FFD60A] font-bold pt-1 border-t border-[#2A3136]">
                  <span>Runtime (ETA)</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {preview.eta_minutes}m
                  </span>
                </div>
              </div>

              {preview.high_value_required && (
                <label className="flex items-start gap-2 p-2 bg-[#2B0C0C] border border-[#FF4D12] text-[11px] text-[#FFF4E0] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={highValueAck}
                    onChange={(e) => setHighValueAck(e.target.checked)}
                    className="mt-0.5 accent-[#FFD60A]"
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
                className="w-full py-2.5 bg-[#C8FF00] hover:bg-[#FFD60A] text-[#0A0A0A] font-display text-lg btn-hard flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                Final cut — {formatINR(preview.total)}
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
