"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  Clock,
  Copy,
  Loader2,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Users,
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
}

export default function CartPanel({
  user,
  cart,
  onCartUpdated,
  onOrderPlaced,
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
  const budgetPct =
    cart && cart.default_budget > 0
      ? Math.min(100, Math.round((cart.total / cart.default_budget) * 100))
      : 0;

  return (
    <aside className="h-full flex flex-col bg-[#141714] border-2 border-[#262D26] rounded-[28px] overflow-hidden chunky-card">
      {/* Header */}
      <div className="px-4 py-3.5 bg-[#101310] border-b-2 border-[#222822] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#FFC900] text-[#0B0D0B] border-2 border-[#0B0D0B] flex items-center justify-center">
            <ShoppingBag className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-display text-sm font-extrabold text-[#FFF7E6] leading-none">
              Your Bag
            </h2>
            <p className="text-[11px] text-[#95A498] mt-0.5 font-semibold">
              {cart?.item_count ?? 0} item{(cart?.item_count ?? 0) === 1 ? "" : "s"}
              {cart && cart.eta_minutes > 0 ? ` · ${cart.eta_minutes}m away` : ""}
            </p>
          </div>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={clearAll}
            className="text-[11px] font-bold text-[#FF5E1A] hover:text-[#FFC900] transition inline-flex items-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear
          </button>
        )}
      </div>

      {/* Group Order Strip */}
      <div className="px-4 py-2.5 bg-[#171B17] border-b-2 border-[#222822] shrink-0">
        {!groupLink ? (
          <button
            type="button"
            disabled={busy}
            onClick={handleCreateGroup}
            className="w-full py-2 px-3 rounded-xl border-2 border-dashed border-[#344034] hover:border-[#FFC900] hover:text-[#FFC900] text-xs font-extrabold text-[#C8D4CA] transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" /> Order with Friends (Share Link)
          </button>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-black text-[#FFF7E6] inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-[#00C853]" /> Group {groupCode}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(groupLink);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
                className="inline-flex items-center gap-1 font-bold text-[#FFC900] cursor-pointer"
              >
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {copied ? "Copied!" : "Copy link"}
              </button>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setInviteOpen(true)}
                className="flex-1 text-center py-1.5 rounded-lg bg-[#6B0A1A] border border-[#FFC900]/50 text-[11px] font-black text-[#FFC900] cursor-pointer hover:bg-[#8A1025] transition"
              >
                Show Invite
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleMergeGroup}
                className="flex-1 py-1.5 rounded-lg bg-[#FFC900] text-[#0B0D0B] text-[11px] font-black hover:bg-[#FFD83B] transition cursor-pointer"
              >
                Pull items
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Items */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5">
        {error && (
          <div className="px-3 py-2 rounded-xl bg-red-500/15 border-2 border-red-500/40 text-red-300 text-xs font-semibold flex items-start gap-2">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {items.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-6 space-y-4">
            <div className="grid grid-cols-2 gap-2 w-40">
              <img src="/images/north-indian.jpg" alt="" className="w-full h-16 object-cover rounded-2xl border border-[#2A312A]" />
              <img src="/images/south-indian.jpg" alt="" className="w-full h-16 object-cover rounded-2xl border border-[#2A312A]" />
              <img src="/images/street-food.jpg" alt="" className="w-full h-16 object-cover rounded-2xl border border-[#2A312A]" />
              <img src="/images/desserts.jpg" alt="" className="w-full h-16 object-cover rounded-2xl border border-[#2A312A]" />
            </div>
            <div>
              <p className="font-display text-base font-extrabold text-[#FFF7E6]">Bag&apos;s empty!</p>
              <p className="text-[11px] text-[#8E9B91] mt-1 max-w-[190px]">
                Tap any sizzling dish card or tell Genie what sounds good.
              </p>
            </div>
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.dish_id}
              className="p-2.5 rounded-2xl border-2 border-[#262E26] bg-[#1B1F1B] flex gap-2.5"
            >
              <img
                src={getDishImage(item.dish_name)}
                alt={item.dish_name}
                className="w-14 h-14 rounded-xl object-cover shrink-0 border border-[#FFC900]/40"
              />
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-start justify-between gap-1.5">
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-[#FFF7E6] truncate">
                      {item.dish_name}
                    </div>
                    <p className="text-[10px] text-[#95A498] truncate">
                      {item.restaurant_name} · {formatINR(item.unit_price)}
                    </p>
                  </div>
                  <span className="text-xs font-black text-[#FFC900] shrink-0">
                    {formatINR(item.line_total)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#00C853]">
                    <ShieldCheck className="w-3 h-3" /> Safe
                  </span>
                  <div className="inline-flex items-center gap-1 bg-[#0B0D0B] border border-[#2D362D] rounded-lg px-1 py-0.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => updateQty(item.dish_id, item.quantity - 1)}
                      className="p-0.5 text-[#C8D4CA] hover:text-[#FFC900] cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-black min-w-[16px] text-center text-[#FFF7E6]">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => updateQty(item.dish_id, item.quantity + 1)}
                      className="p-0.5 text-[#C8D4CA] hover:text-[#FFC900] cursor-pointer"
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

      {/* Totals & Confirm */}
      {items.length > 0 && cart && (
        <div className="p-4 border-t-2 border-[#222822] bg-[#101310] space-y-3 shrink-0">
          <div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-[#95A498] font-bold">Budget</span>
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
            <div className="h-2 w-full rounded-full bg-[#222822] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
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

          <div className="space-y-1 text-xs">
            <div className="flex justify-between text-[#9AA89D]">
              <span>Subtotal</span>
              <span>{formatINR(cart.subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#9AA89D]">
              <span>Delivery</span>
              <span className={cart.delivery_fee === 0 ? "text-[#00C853] font-bold" : ""}>
                {cart.delivery_fee === 0 ? "FREE" : formatINR(cart.delivery_fee)}
              </span>
            </div>
            <div className="flex justify-between text-[#9AA89D]">
              <span>GST (5%)</span>
              <span>{formatINR(cart.tax)}</span>
            </div>
            <div className="flex justify-between font-display font-extrabold text-base pt-1.5 border-t border-[#262E26] text-[#FFF7E6]">
              <span>Total</span>
              <span className="text-[#FFC900]">{formatINR(cart.total)}</span>
            </div>
          </div>

          <div className="flex items-start gap-1.5 text-[11px] text-[#95A498]">
            <MapPin className="w-3.5 h-3.5 text-[#00C853] shrink-0 mt-0.5" />
            <span className="line-clamp-1">{user.address}</span>
          </div>

          {!preview ? (
            <button
              type="button"
              disabled={busy}
              onClick={handlePreview}
              className="w-full py-3 rounded-2xl bg-[#FFC900] hover:bg-[#FFD83B] text-[#0B0D0B] font-display text-sm font-extrabold border-2 border-[#0B0D0B] chunky-btn flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              Review Order →
            </button>
          ) : (
            <div className="space-y-2.5 p-3 rounded-2xl bg-[#1A1F1A] border-2 border-[#FFC900]">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-black text-[#FFF7E6]">One tap to feast</span>
                <span className="inline-flex items-center gap-1 text-[#FFC900] font-bold">
                  <Clock className="w-3 h-3" /> {preview.eta_minutes}m
                </span>
              </div>
              {preview.high_value_required && (
                <label className="flex items-start gap-2 p-2 rounded-xl bg-[#FF5E1A]/15 border border-[#FF5E1A]/50 text-[11px] text-[#FFD9C7] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={highValueAck}
                    onChange={(e) => setHighValueAck(e.target.checked)}
                    className="mt-0.5 accent-[#FFC900]"
                  />
                  <span>
                    <strong>Big feast alert (&gt;₹2,000):</strong> Confirm placing{" "}
                    {formatINR(preview.total)}.
                  </span>
                </label>
              )}
              <button
                type="button"
                disabled={busy || (preview.high_value_required && !highValueAck)}
                onClick={handleConfirmOrder}
                className="w-full py-3 rounded-xl bg-[#00C853] hover:bg-[#00DF5E] text-[#0B0D0B] font-display text-sm font-extrabold border-2 border-[#0B0D0B] chunky-btn flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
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
