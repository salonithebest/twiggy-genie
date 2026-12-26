"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Compass,
  Loader2,
  LogOut,
  MessageSquare,
  Package,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import type { ContextualSuggestionBundle } from "@/lib/suggestions";
import type { CartSummary, OrderRecord, PublicUser } from "@/lib/types";
import { formatINR } from "@/lib/utils";
import AuthModal from "./AuthModal";
import CartPanel from "./CartPanel";
import CartToast, { type CartToastData } from "./CartToast";
import ChatPanel from "./ChatPanel";
import ExploreDrawer from "./ExploreDrawer";
import FoodMarquee from "./FoodMarquee";
import OrderTrackerCard from "./OrderTrackerCard";
import ProfileDrawer from "./ProfileDrawer";
import SectionBurgerTracker from "./SectionBurgerTracker";

type Tab = "chat" | "explore" | "orders";

export default function GenieApp() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [booting, setBooting] = useState(true);
  const [tab, setTab] = useState<Tab>("chat");
  const [cart, setCart] = useState<CartSummary | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [suggestions, setSuggestions] = useState<ContextualSuggestionBundle | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [bagDrawerOpen, setBagDrawerOpen] = useState(false);
  const [bagPulse, setBagPulse] = useState(false);
  const [toast, setToast] = useState<CartToastData | null>(null);
  const [latestOrder, setLatestOrder] = useState<OrderRecord | null>(null);
  const [queuedPrompt, setQueuedPrompt] = useState<{ id: number; text: string } | null>(null);
  const prevCartCountRef = useRef<number>(0);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((next: Omit<CartToastData, "id">) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ ...next, id: Date.now() });
    toastTimerRef.current = setTimeout(() => setToast(null), 3700);
  }, []);

  /**
   * Central cart updater: fires a juicy header pulse + "Added to Bag" popup
   * whenever ANY dish is added (from Chat, Explore, Cart +, or Group Pull)!
   */
  const handleCartUpdated = useCallback(
    (nextCart: CartSummary, meta?: { dishName?: string; kind?: "added" | "removed" }) => {
      const prevCount = prevCartCountRef.current;
      prevCartCountRef.current = nextCart.item_count;
      setCart(nextCart);

      if (nextCart.item_count > prevCount) {
        setBagPulse(true);
        setTimeout(() => setBagPulse(false), 520);
        const newest = nextCart.items[nextCart.items.length - 1];
        showToast({
          dishName: meta?.dishName ?? newest?.dish_name ?? "Dish",
          itemCount: nextCart.item_count,
          total: nextCart.total,
          kind: "added",
        });
      } else if (meta?.kind === "removed" && meta.dishName) {
        showToast({
          dishName: meta.dishName,
          itemCount: nextCart.item_count,
          total: nextCart.total,
          kind: "removed",
        });
      }
    },
    [showToast]
  );

  const handleSafetyBlocked = useCallback(
    (dishName: string, message: string) => {
      showToast({
        dishName,
        itemCount: cart?.item_count ?? 0,
        total: cart?.total ?? 0,
        kind: "blocked",
        message,
      });
    },
    [cart, showToast]
  );

  const loadUserWorkspace = useCallback(async () => {
    const [cRes, oRes, sRes] = await Promise.all([
      fetch("/api/cart"),
      fetch("/api/orders"),
      fetch("/api/suggestions"),
    ]);
    if (cRes.ok) {
      const c = (await cRes.json()) as CartSummary;
      prevCartCountRef.current = c.item_count;
      setCart(c);
    }
    if (oRes.ok) {
      const oData = await oRes.json();
      setOrders(oData.orders ?? []);
    }
    if (sRes.ok) setSuggestions(await sRes.json());
  }, []);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then(async (d) => {
        if (d?.user) {
          setUser(d.user);
          await loadUserWorkspace();
        }
      })
      .finally(() => setBooting(false));
  }, [loadUserWorkspace]);

  const handleAuthenticated = async (u: PublicUser) => {
    setUser(u);
    await loadUserWorkspace();
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setCart(null);
    prevCartCountRef.current = 0;
    setOrders([]);
    setSuggestions(null);
    setLatestOrder(null);
  };

  const handleOrderPlaced = (order: OrderRecord) => {
    setLatestOrder(order);
    setOrders((prev) => [order, ...prev.filter((o) => o.id !== order.id)]);
    showToast({
      dishName: `Order ${order.id} placed!`,
      itemCount: 0,
      total: order.total,
      kind: "added",
      message: `Arriving in ~${order.eta_minutes} mins`,
    });
  };

  const handleOrderUpdated = (order: OrderRecord) => {
    setOrders((prev) => prev.map((o) => (o.id === order.id ? order : o)));
  };

  const handleMarqueePick = (prompt: string) => {
    setTab("chat");
    setQueuedPrompt({ id: Date.now(), text: prompt });
  };

  if (booting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-food-grid text-sm font-bold text-[#FFC900] gap-2">
        <Loader2 className="w-5 h-5 animate-spin" /> Heating up the grill...
      </div>
    );
  }

  if (!user) {
    return <AuthModal onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="h-screen flex flex-col bg-food-grid text-[#FFF7E6] overflow-hidden relative">
      {/* Juicy Top-Center "Added to Bag" Popup Toast */}
      <CartToast
        toast={toast}
        onDismiss={() => setToast(null)}
        onViewCart={() => setBagDrawerOpen(true)}
      />

      {/* Glassmorphic Dark Chunky Header */}
      <header className="px-3 sm:px-6 h-16 bg-[#0E110F]/90 backdrop-blur-xl border-b-2 border-[#232A24] flex items-center justify-between gap-2 sm:gap-3 shrink-0 z-20">
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-10 h-10 rounded-2xl bg-[#FFC900] border-2 border-[#0B0D0B] chunky-btn flex items-center justify-center text-xl">
            🍔
          </div>
          <div className="leading-none hidden sm:block">
            <div className="font-display text-xl font-extrabold tracking-tight">
              twiggy<span className="text-[#FFC900]">.</span>
            </div>
            <div className="text-[10px] text-[#8E9B91] font-bold uppercase tracking-wider mt-0.5">
              {user.city} · Fresh &amp; Fast
            </div>
          </div>
        </div>

        {/* Center Tabs */}
        <nav className="flex items-center gap-1 p-1 rounded-2xl bg-[#0B0D0B] border-2 border-[#232A24]">
          {[
            { id: "chat" as Tab, label: "Order Chat", icon: MessageSquare },
            { id: "explore" as Tab, label: "Explore 120+", icon: Compass },
            {
              id: "orders" as Tab,
              label: `Orders${orders.length ? ` (${orders.length})` : ""}`,
              icon: Package,
            },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 sm:px-3.5 py-1.5 rounded-xl text-xs font-black inline-flex items-center gap-1.5 transition cursor-pointer ${
                  tab === t.id
                    ? "bg-[#FFC900] text-[#0B0D0B] border border-[#0B0D0B] shadow-sm"
                    : "text-[#A3B0A6] hover:text-[#FFF7E6]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{t.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Live Pulsing Bag Button + Profile + Logout */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setBagDrawerOpen(true)}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border-2 text-xs font-black transition cursor-pointer ${
              (cart?.item_count ?? 0) > 0
                ? "bg-[#FFC900] text-[#0B0D0B] border-[#0B0D0B] chunky-btn"
                : "bg-[#191E19] text-[#FFF7E6] border-[#2C352C] hover:border-[#FFC900]"
            } ${bagPulse ? "animate-bag-pulse" : ""}`}
          >
            <ShoppingBag className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>{cart?.item_count ?? 0}</span>
            {(cart?.total ?? 0) > 0 && (
              <span className="hidden sm:inline border-l border-black/20 pl-2">
                {formatINR(cart!.total)}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#182219] border-2 border-[#00C853]/60 text-[11px] font-black text-[#FFF7E6] hover:border-[#FFC900] transition cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[#00C853]" />
            <span className="capitalize">{user.diet}</span>
            {user.allergens.length > 0 && (
              <span className="hidden lg:inline text-[#FFC900]">
                · No {user.allergens.join(", ")}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            title="Log out"
            className="p-2 rounded-xl border-2 border-[#232A24] bg-[#161A16] text-[#A3B0A6] hover:text-[#FFC900] hover:border-[#FFC900] transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Continuous Food Ribbon */}
      <div className="bg-[#070907]/90 border-b-2 border-[#1F251F] px-2 py-1 shrink-0">
        <FoodMarquee variant="slim" onPickPrompt={handleMarqueePick} />
      </div>

      {/* Roomy 12-col Main Workspace (8 main / 4 roomy 380–440px bag on desktop!) */}
      <main className="flex-1 min-h-0 p-3 sm:p-4 grid lg:grid-cols-12 gap-4 overflow-hidden max-w-[1600px] w-full mx-auto">
        <div className="lg:col-span-8 min-h-0 overflow-hidden">
          {tab === "chat" && (
            <ChatPanel
              user={user}
              suggestions={suggestions}
              onCartUpdated={(c) => handleCartUpdated(c)}
              onOrderPlaced={handleOrderPlaced}
              externalOrderToShow={latestOrder}
              externalPrompt={queuedPrompt}
            />
          )}
          {tab === "explore" && (
            <ExploreDrawer
              userCity={user.city}
              onCartUpdated={(c, dishName) => handleCartUpdated(c, { dishName, kind: "added" })}
              onBlocked={handleSafetyBlocked}
            />
          )}
          {tab === "orders" && (
            <div className="h-full overflow-y-auto space-y-3 pr-1">
              {orders.length === 0 ? (
                <div className="h-full bg-[#141815] border-2 border-[#2A322B] rounded-[28px] flex flex-col items-center justify-center text-center p-8 text-[#9AA89D] chunky-card">
                  <Package className="w-10 h-10 mb-2 text-[#FFC900]" />
                  <p className="font-display text-lg font-extrabold text-[#FFF7E6]">No orders yet</p>
                  <p className="text-xs mt-1">
                    Tap any sizzling dish above or chat to place your first hot order!
                  </p>
                </div>
              ) : (
                orders.map((ord) => (
                  <OrderTrackerCard
                    key={ord.id}
                    initialOrder={ord}
                    onOrderUpdated={handleOrderUpdated}
                  />
                ))
              )}
            </div>
          )}
        </div>

        {/* Roomy Desktop Bag Column (col-span-4 = wide, zero clipping!) */}
        <div className="hidden lg:block lg:col-span-4 min-h-0 overflow-hidden">
          <CartPanel
            user={user}
            cart={cart}
            onCartUpdated={(c) => handleCartUpdated(c)}
            onOrderPlaced={handleOrderPlaced}
            onExpandFull={() => setBagDrawerOpen(true)}
          />
        </div>
      </main>

      {/* Sticky Mobile / Narrow-Screen Bottom Cart Bar (NEVER hidden!) */}
      {(cart?.item_count ?? 0) > 0 && (
        <div className="lg:hidden fixed bottom-4 inset-x-4 z-30">
          <button
            type="button"
            onClick={() => setBagDrawerOpen(true)}
            className="w-full py-3.5 px-5 rounded-2xl bg-[#FFC900] text-[#0B0D0B] border-2 border-[#0B0D0B] chunky-btn flex items-center justify-between font-display font-extrabold text-sm cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 stroke-[2.5]" />
              {cart!.item_count} item{cart!.item_count === 1 ? "" : "s"} in your bag
            </span>
            <span>{formatINR(cart!.total)} · View →</span>
          </button>
        </div>
      )}

      {/* Slide-Over Full-Height Bag Drawer (works on ALL viewports!) */}
      {bagDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex justify-end"
          onClick={() => setBagDrawerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md h-full animate-drawer-in"
          >
            <CartPanel
              user={user}
              cart={cart}
              onCartUpdated={(c) => handleCartUpdated(c)}
              onOrderPlaced={handleOrderPlaced}
              isDrawer
              onCloseDrawer={() => setBagDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Playful bouncing mini-burger moving across sections */}
      <SectionBurgerTracker section={tab} />

      {profileOpen && (
        <ProfileDrawer
          user={user}
          onClose={() => setProfileOpen(false)}
          onSaved={async (u) => {
            setUser(u);
            await loadUserWorkspace();
          }}
        />
      )}
    </div>
  );
}
