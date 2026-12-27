"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Banknote,
  Check,
  Clock,
  Copy,
  CreditCard,
  Loader2,
  MapPin,
  Maximize2,
  Minus,
  Phone,
  Plus,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Trash2,
  User,
  Users,
  X,
} from "lucide-react";
import { getDishImage } from "@/lib/food-images";
import type {
  CartSummary,
  OrderPreviewRecord,
  OrderRecord,
  PaymentMethod,
  PublicUser,
} from "@/lib/types";
import { formatINR } from "@/lib/utils";
import GroupInvitePopup from "./GroupInvitePopup";
import { PepChilliRed } from "./PepIngredients";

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

const SLOT_LABELS = ["FIRST BITE", "MAIN CRUSH", "SWEET / EXTRA"];
const NOTE_CHIPS = ["Leave at door", "Call on arrival", "Don't ring bell"];

const PAYMENT_OPTIONS: {
  id: PaymentMethod;
  title: string;
  sub: string;
  Icon: typeof Banknote;
}[] = [
  { id: "cod", title: "Cash on Delivery", sub: "Pay at door", Icon: Banknote },
  { id: "upi", title: "UPI (Demo)", sub: "Free instant pay", Icon: Smartphone },
  { id: "card", title: "Card (Demo)", sub: "Free instant pay", Icon: CreditCard },
];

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

  // Real food-delivery checkout fields
  const [recipientName, setRecipientName] = useState(user.name);
  const [contactPhone, setContactPhone] = useState("");
  const [deliveryNote, setDeliveryNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");

  const [groupLink, setGroupLink] = useState<string | null>(null);
  const [groupCode, setGroupCode] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setRecipientName(user.name);
  }, [user.name]);

  useEffect(() => {
    try {
      const savedPhone = localStorage.getItem("twiggy_contact_phone");
      if (savedPhone) setContactPhone(savedPhone);
    } catch {
      // ignore
    }
  }, []);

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
    const digits = contactPhone.replace(/\D/g, "");
    if (!recipientName.trim()) {
      setError("Please enter the recipient name so our rider knows who to deliver to.");
      return;
    }
    if (digits.length < 10) {
      setError("Please enter a valid 10-digit mobile number for delivery updates.");
      return;
    }
    try {
      localStorage.setItem("twiggy_contact_phone", contactPhone.trim());
    } catch {
      // ignore
    }

    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmation_id: preview.confirmation_id,
          confirm_high_value: preview.high_value_required ? highValueAck : undefined,
          recipient_name: recipientName.trim(),
          contact_phone: contactPhone.trim(),
          payment_method: paymentMethod,
          delivery_note: deliveryNote.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not place order.");
        return;
      }
      setPreview(null);
      setHighValueAck(false);
      setDeliveryNote("");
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
  const totalSlots = Math.max(3, items.length);
  const slotIndexes = Array.from({ length: totalSlots }, (_, i) => i);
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
      className={`h-full flex flex-col bg-[#FF6500] overflow-hidden ${
        isDrawer
          ? "w-full border-l-[4px] border-[#11110F]"
          : "rounded-3xl comic-heavy comic-shadow"
      }`}
    >
      {/* Clean, bold header */}
      <div className={`px-4 ${isDrawer ? "pt-4 pb-3" : "pt-3 pb-2.5"} flex items-center justify-between gap-2 shrink-0`}>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-2xl uppercase text-[#11110F] leading-none">
              OPEN THE BAG.
            </h2>
          </div>
          <p className="text-[11px] font-bold text-[#FFFAF0] mt-0.5 font-mono-num">
            {cart?.item_count ?? 0} item{(cart?.item_count ?? 0) === 1 ? "" : "s"}
            {cart && cart.eta_minutes > 0 ? ` · ~${cart.eta_minutes}m delivery` : " · ready to fill"}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {items.length > 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={clearAll}
              className="px-2.5 py-1 rounded-full bg-[#FFFAF0] hover:bg-[#FE1701] hover:text-[#FFFAF0] border-2 border-[#11110F] text-[10px] font-extrabold uppercase text-[#11110F] cursor-pointer transition"
            >
              Clear
            </button>
          )}
          {!isDrawer && onExpandFull && (
            <button
              type="button"
              onClick={onExpandFull}
              aria-label="Expand full bag drawer"
              className="p-2 rounded-full bg-[#FFFAF0] hover:bg-[#FFC521] border-2 border-[#11110F] text-[#11110F] cursor-pointer transition"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
          {isDrawer && onCloseDrawer && (
            <button
              type="button"
              onClick={onCloseDrawer}
              aria-label="Close bag drawer"
              className="p-2 rounded-full bg-[#FFFAF0] hover:bg-[#11110F] hover:text-[#FFFAF0] border-2 border-[#11110F] text-[#11110F] cursor-pointer transition"
            >
              <X className="w-4 h-4 stroke-[3]" />
            </button>
          )}
        </div>
      </div>

      {/* Group Order bar */}
      <div className="px-3 pb-2 shrink-0">
        {!groupLink ? (
          <button
            type="button"
            disabled={busy}
            onClick={handleCreateGroup}
            className="w-full py-1.5 rounded-full bg-[#FFFAF0] hover:bg-[#FFC521] border-2 border-[#11110F] text-[11px] font-extrabold text-[#11110F] inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-[2px_2px_0_#11110F] transition"
          >
            <Users className="w-3.5 h-3.5" /> Order with friends (group link)
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="flex-1 py-1.5 rounded-full bg-[#11110F] border-2 border-[#FFFAF0] text-[11px] font-extrabold text-[#FFC521] cursor-pointer"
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
              className="p-1.5 rounded-full bg-[#FFC521] border-2 border-[#11110F] text-[#11110F] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleMergeGroup}
              className="px-2.5 py-1 rounded-full bg-[#5AC52F] border-2 border-[#11110F] text-[#11110F] text-[11px] font-extrabold cursor-pointer"
            >
              Pull
            </button>
          </div>
        )}
      </div>

      {/* Scrollable Kraft Tray + Checkout Details (all smoothly visible!) */}
      <div className="flex-1 min-h-0 px-3 pb-3 flex flex-col overflow-hidden">
        <div
          className="flex-1 min-h-0 rounded-2xl border-[3px] border-[#5E3A1A] shadow-[inset_0_4px_12px_rgba(52,29,9,0.35),0_4px_0_#11110F] p-2 overflow-y-auto space-y-2.5"
          style={{
            background: "linear-gradient(155deg, #CFA06A 0%, #B98349 55%, #9B6733 100%)",
          }}
        >
          <div
            className="rounded-xl border-2 border-[#6D4722] p-2.5 space-y-2.5"
            style={{ backgroundColor: "#F5ECE0" }}
          >
            {error && (
              <div className="p-2.5 rounded-xl bg-[#FFE5E5] border-2 border-[#11110F] text-[#B31924] text-[11px] font-bold flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#FE1701]" />
                <span>{error}</span>
              </div>
            )}

            {/* Free Delivery Progress */}
            {items.length > 0 && cart && (
              <div className="px-2.5 py-2 rounded-xl bg-[#E7F9E0] border-2 border-[#11110F]">
                <div className="flex justify-between text-[11px] font-extrabold mb-1">
                  {remaining > 0 ? (
                    <span className="text-[#11110F]">
                      Add <strong className="text-[#E23744]">{formatINR(remaining)}</strong> for free delivery
                    </span>
                  ) : (
                    <span className="text-[#0F8A3B] inline-flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> Free delivery unlocked!
                    </span>
                  )}
                  <span className="font-mono-num">{freePct}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-white border border-[#11110F] overflow-hidden">
                  <div
                    className="h-full bg-[#5AC52F] transition-all duration-300"
                    style={{ width: `${freePct}%` }}
                  />
                </div>
              </div>
            )}

            {/* Molded Cardboard Slots */}
            {slotIndexes.map((idx) => {
              const item = items[idx];
              if (!item) {
                return (
                  <div
                    key={`empty-slot-${idx}`}
                    className="rounded-xl p-2 border-2 border-[#8B5E34] bg-[#C89964]/70"
                  >
                    <div className="rounded-lg border-2 border-dashed border-[#FFFAF0]/90 px-3 py-2.5 flex items-center justify-between gap-2 text-[#4E2E11]">
                      <div className="flex items-center gap-2">
                        <PepChilliRed className="w-7 h-7 opacity-55 -rotate-12" />
                        <div>
                          <div className="font-display text-[11px] uppercase leading-none">
                            {SLOT_LABELS[idx] ?? `SLOT ${idx + 1}`}
                          </div>
                          <div className="text-[10px] font-bold opacity-80 mt-0.5">
                            Empty — add a dish
                          </div>
                        </div>
                      </div>
                      <ShoppingBag className="w-4 h-4 opacity-40 shrink-0" />
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={item.dish_id}
                  className="rounded-xl bg-[#FFFFFF] border-2 border-[#11110F] shadow-[2px_2px_0_#11110F] p-2.5 flex gap-2.5 items-start"
                >
                  <img
                    src={getDishImage(item.dish_name)}
                    alt={item.dish_name}
                    className="w-14 h-14 rounded-lg object-cover shrink-0 border-2 border-[#11110F]"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-1">
                      <h3 className="text-xs font-extrabold leading-snug text-[#11110F] line-clamp-2">
                        {item.dish_name}
                      </h3>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => updateQty(item.dish_id, 0)}
                        aria-label={`Remove ${item.dish_name}`}
                        className="p-1 rounded text-[#5A5344] hover:text-[#FE1701] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[10px] font-semibold text-[#5A5344] truncate">
                      {item.restaurant_name}
                    </p>
                    <div className="flex items-center justify-between gap-1.5 mt-1.5">
                      <span className="font-mono-num text-xs font-extrabold text-[#11110F]">
                        {formatINR(item.line_total)}
                      </span>
                      <div className="inline-flex items-center gap-0.5 rounded-full bg-[#FFF0EE] border-2 border-[#11110F] px-0.5 py-0.5">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => updateQty(item.dish_id, item.quantity - 1)}
                          aria-label={`Decrease quantity of ${item.dish_name}`}
                          className="p-1 rounded-full text-[#E23744] hover:bg-[#E23744] hover:text-white cursor-pointer"
                        >
                          <Minus className="w-2.5 h-2.5 stroke-[3]" />
                        </button>
                        <span className="font-mono-num text-[11px] font-extrabold min-w-[18px] text-center text-[#11110F]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => updateQty(item.dish_id, item.quantity + 1)}
                          aria-label={`Increase quantity of ${item.dish_name}`}
                          className="p-1 rounded-full text-[#E23744] hover:bg-[#E23744] hover:text-white cursor-pointer"
                        >
                          <Plus className="w-2.5 h-2.5 stroke-[3]" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Full Real Checkout Form right inside when preview is open */}
            {preview && (
              <div className="rounded-2xl bg-[#FFFFFF] border-2 border-[#11110F] shadow-[3px_3px_0_#11110F] p-3 space-y-3 text-xs">
                <div className="flex items-center justify-between border-b-2 border-dashed border-[#E5DAC2] pb-1.5">
                  <span className="font-display text-sm uppercase text-[#11110F]">
                    Checkout Details
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono-num text-[11px] font-extrabold text-[#FF6500]">
                    <Clock className="w-3 h-3" /> {preview.eta_minutes}m
                  </span>
                </div>

                {/* Recipient Name + Phone Number */}
                <div className="space-y-2">
                  <label className="block">
                    <span className="text-[10px] font-extrabold uppercase text-[#5A5344] flex items-center gap-1">
                      <User className="w-3 h-3 text-[#FF6500]" /> Name *
                    </span>
                    <input
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      placeholder="Who is receiving this order?"
                      className="mt-1 w-full px-3 py-1.5 rounded-xl bg-[#FFFAF0] border-2 border-[#11110F] text-xs font-bold text-[#11110F]"
                    />
                  </label>

                  <label className="block">
                    <span className="text-[10px] font-extrabold uppercase text-[#5A5344] flex items-center gap-1">
                      <Phone className="w-3 h-3 text-[#0F8A3B]" /> Contact Phone *
                    </span>
                    <input
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="10-digit mobile number"
                      className="mt-1 w-full px-3 py-1.5 rounded-xl bg-[#FFFAF0] border-2 border-[#11110F] font-mono-num text-xs font-bold text-[#11110F]"
                    />
                  </label>

                  <div>
                    <span className="text-[10px] font-extrabold uppercase text-[#5A5344] block mb-1">
                      Delivery note (optional)
                    </span>
                    <input
                      value={deliveryNote}
                      onChange={(e) => setDeliveryNote(e.target.value)}
                      placeholder="Gate code, landmark, spice preference..."
                      className="w-full px-3 py-1.5 rounded-xl bg-[#FFFAF0] border border-[#11110F] text-[11px] font-semibold text-[#11110F]"
                    />
                    <div className="flex flex-wrap gap-1 mt-1">
                      {NOTE_CHIPS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setDeliveryNote(c)}
                          className="px-2 py-0.5 rounded-full bg-[#F3EAD6] hover:bg-[#FFC521] border border-[#11110F]/40 text-[10px] font-bold cursor-pointer"
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Payment Method (COD + Free Demo Online) */}
                <div>
                  <span className="text-[10px] font-extrabold uppercase text-[#5A5344] block mb-1.5">
                    Payment Method
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {PAYMENT_OPTIONS.map((opt) => {
                      const Icon = opt.Icon;
                      const active = paymentMethod === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPaymentMethod(opt.id)}
                          className={`p-2 rounded-xl border-2 text-center cursor-pointer transition ${
                            active
                              ? "bg-[#FFC521] border-[#11110F] shadow-[2px_2px_0_#11110F]"
                              : "bg-[#FFFAF0] border-[#D4CBB8] hover:border-[#11110F]"
                          }`}
                        >
                          <Icon className="w-4 h-4 mx-auto text-[#11110F]" />
                          <div className="text-[10px] font-extrabold leading-tight mt-1 text-[#11110F]">
                            {opt.id === "cod" ? "Cash" : opt.id.toUpperCase()}
                          </div>
                          <div className="text-[9px] font-semibold text-[#5A5344] leading-tight">
                            {opt.sub}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Bill Breakdown */}
                <div className="space-y-1 font-mono-num text-[11px] font-bold text-[#11110F] pt-2 border-t-2 border-dashed border-[#E5DAC2]">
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
                  <div className="flex justify-between text-sm font-extrabold pt-1 border-t border-[#11110F]/20">
                    <span>To Pay</span>
                    <span>{formatINR(preview.total)}</span>
                  </div>
                </div>

                {preview.high_value_required && (
                  <label className="flex items-start gap-2 p-2 rounded-xl bg-[#FFF3CD] border-2 border-[#11110F] text-[10px] font-bold text-[#11110F] cursor-pointer">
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
                  className="pal-btn w-full py-2.5 rounded-full bg-[#5AC52F] text-[#11110F] font-extrabold text-xs uppercase flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {paymentMethod === "cod"
                    ? `Place COD order · ${formatINR(preview.total)}`
                    : `Pay free demo & order · ${formatINR(preview.total)}`}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Totals & Review Trigger */}
      {items.length > 0 && cart && (
        <div className="p-3 border-t-[3px] border-[#11110F] bg-[#FFFAF0] space-y-2 shrink-0">
          <div className="flex items-center justify-between text-[10px] font-bold">
            <span className="text-[#5A5344]">Budget used</span>
            <span
              className={`font-mono-num font-extrabold ${
                cart.high_value_order
                  ? "text-[#FE1701]"
                  : cart.exceeds_default_budget
                  ? "text-[#FF6500]"
                  : "text-[#0F8A3B]"
              }`}
            >
              {formatINR(cart.total)} / {formatINR(cart.default_budget)} ({budgetPct}%)
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-mono-num text-xl font-extrabold text-[#11110F] leading-none">
                {formatINR(cart.total)}
              </div>
              <div className="text-[10px] font-bold text-[#5A5344] flex items-center gap-1 truncate mt-0.5">
                <MapPin className="w-3 h-3 text-[#FF6500] shrink-0" />
                <span className="truncate">{user.address}</span>
              </div>
            </div>

            {!preview ? (
              <button
                type="button"
                disabled={busy}
                onClick={handlePreview}
                className="pal-btn px-4 py-2 rounded-full bg-[#11110F] text-[#FFC521] font-extrabold text-xs uppercase cursor-pointer disabled:opacity-50 shrink-0"
              >
                {busy ? "Loading..." : "Checkout →"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="px-3 py-1.5 rounded-full bg-[#F3EAD6] border-2 border-[#11110F] text-[11px] font-extrabold text-[#11110F] cursor-pointer shrink-0"
              >
                Close
              </button>
            )}
          </div>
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
