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
  UtensilsCrossed,
  Volume2,
  VolumeX,
} from "lucide-react";
import { getDishImage } from "@/lib/food-images";
import type { ContextualSuggestionBundle } from "@/lib/suggestions";
import type { CartSummary, OrderRecord, PublicUser } from "@/lib/types";
import { formatINR } from "@/lib/utils";
import CartPanel from "./CartPanel";
import CartToast, { type CartToastData } from "./CartToast";
import ChatPanel from "./ChatPanel";
import ExploreDrawer from "./ExploreDrawer";
import FoodMarquee, { type MarqueeDishItem } from "./FoodMarquee";
import LandingTrailer from "./LandingTrailer";
import OrderTrackerCard from "./OrderTrackerCard";
import ProfileDrawer from "./ProfileDrawer";

type Tab = "chat" | "explore" | "orders";

interface SafeCatalogDish {
  id: string;
  name: string;
  restaurant_name: string;
  cuisine: string;
  price: number;
  eta_minutes: number;
  veg_type: "veg" | "egg" | "nonveg";
}

export default function GenieApp() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [booting, setBooting] = useState(true);
  const [tab, setTab] = useState<Tab>("chat");
  const [cart, setCart] = useState<CartSummary | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [suggestions, setSuggestions] = useState<ContextualSuggestionBundle | null>(null);
  const [safeDishes, setSafeDishes] = useState<SafeCatalogDish[]>([]);
  const [profileOpen, setProfileOpen] = useState(false);
  const [bagDrawerOpen, setBagDrawerOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [bagShakeKey, setBagShakeKey] = useState(0);
  const [toast, setToast] = useState<CartToastData | null>(null);
  const [latestOrder, setLatestOrder] = useState<OrderRecord | null>(null);
  const [queuedPrompt, setQueuedPrompt] = useState<{ id: number; text: string } | null>(null);
  const prevCartCountRef = useRef<number>(0);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onVis = () => {
      document.body.classList.toggle("tab-hidden", document.hidden);
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const showToast = useCallback((next: Omit<CartToastData, "id">) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ ...next, id: Date.now() });
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  }, []);

  const handleCartUpdated = useCallback(
    (nextCart: CartSummary, meta?: { dishName?: string; kind?: "added" | "removed" }) => {
      const prevCount = prevCartCountRef.current;
      prevCartCountRef.current = nextCart.item_count;
      setCart(nextCart);

      if (nextCart.item_count > prevCount) {
        setBagShakeKey((k) => k + 1);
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

  const loadSafeCatalog = useCallback(async (u: PublicUser) => {
    const params = new URLSearchParams({
      city: u.city,
      diet: u.diet,
      allergens: u.allergens.join(","),
      max_price: String(u.default_budget),
    });
    const res = await fetch(`/api/catalog/preview?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setSafeDishes(data.dishes ?? []);
    }
  }, []);

  const loadUserWorkspace = useCallback(
    async (u: PublicUser) => {
      const [cRes, oRes, sRes] = await Promise.all([
        fetch("/api/cart"),
        fetch("/api/orders"),
        fetch("/api/suggestions"),
        loadSafeCatalog(u),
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
    },
    [loadSafeCatalog]
  );

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then(async (d) => {
        if (d?.user) {
          setUser(d.user);
          await loadUserWorkspace(d.user);
        }
      })
      .finally(() => setBooting(false));
  }, [loadUserWorkspace]);

  const handleAuthenticated = async (u: PublicUser) => {
    setUser(u);
    await loadUserWorkspace(u);
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setCart(null);
    prevCartCountRef.current = 0;
    setOrders([]);
    setSuggestions(null);
    setSafeDishes([]);
    setLatestOrder(null);
  };

  const handleOrderPlaced = (order: OrderRecord) => {
    setLatestOrder(order);
    setOrders((prev) => [order, ...prev.filter((o) => o.id !== order.id)]);
    showToast({
      dishName: `Order ${order.id} confirmed!`,
      itemCount: 0,
      total: order.total,
      kind: "added",
      message: `Estimated arrival: ${order.eta_minutes} mins`,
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
      <div className="min-h-screen flex items-center justify-center cinema-grade text-sm font-semibold text-[#FFD13B] gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Heating up the kitchen...
      </div>
    );
  }

  if (!user) {
    return <LandingTrailer onAuthenticated={handleAuthenticated} />;
  }

  const marqueeItems: MarqueeDishItem[] = safeDishes.slice(0, 10).map((d) => ({
    id: d.id,
    src: getDishImage(d.name, d.cuisine),
    title: d.name,
    cuisine: d.cuisine,
    price: d.price,
    prompt: `Order ${d.name} from ${d.restaurant_name}`,
  }));

  return (
    <div className="h-screen flex flex-col cinema-grade text-[#FFF7EA] overflow-hidden relative">
      <div className="film-grain" aria-hidden="true" />

      <CartToast
        toast={toast}
        onDismiss={() => setToast(null)}
        onViewCart={() => setBagDrawerOpen(true)}
      />

      {/* Sleek Frosted Glass Header */}
      <header className="px-4 sm:px-6 h-16 bg-[#12100E]/85 backdrop-blur-xl border-b border-white/[0.08] flex items-center justify-between gap-3 shrink-0 z-20">
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#FFD13B] to-[#FF5722] flex items-center justify-center text-[#0D0C0B] shadow-lg shadow-[#FF5722]/25">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <div className="leading-none hidden sm:block">
            <div className="font-display text-xl tracking-tight">
              Twiggy<span className="text-[#FFD13B]">.</span>
            </div>
            <div className="text-[11px] text-[#C9BFA9] font-medium mt-0.5">
              {user.city} · fresh &amp; fast
            </div>
          </div>
        </div>

        {/* Sleek Pill Tab Switcher */}
        <nav
          className="flex items-center gap-1 p-1 rounded-full bg-white/[0.06] border border-white/[0.08]"
          aria-label="Main sections"
        >
          {[
            { id: "chat" as Tab, label: "Genie Chat", icon: MessageSquare },
            { id: "explore" as Tab, label: "Menu", icon: Compass },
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
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition ${
                  tab === t.id
                    ? "bg-[#FFD13B] text-[#0D0C0B] shadow-md"
                    : "text-[#C9BFA9] hover:text-[#FFF7EA]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{t.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            aria-label={soundOn ? "Mute sound" : "Enable sound"}
            className="hidden sm:inline-flex p-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[#FFF7EA] cursor-pointer transition"
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setBagDrawerOpen(true)}
            aria-label={`Open bag with ${cart?.item_count ?? 0} items`}
            className={`px-3.5 py-1.5 rounded-full font-mono-num text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition ${
              (cart?.item_count ?? 0) > 0
                ? "bg-[#FFD13B] text-[#0D0C0B] shadow-lg shadow-[#FFD13B]/25"
                : "bg-white/[0.06] text-[#FFF7EA] border border-white/10 hover:border-[#FFD13B]/50"
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{cart?.item_count ?? 0}</span>
            {(cart?.total ?? 0) > 0 && (
              <span className="hidden sm:inline border-l border-[#0D0C0B]/25 pl-2">
                {formatINR(cart!.total)}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#22D36B]/15 border border-[#22D36B]/40 text-xs font-bold text-[#6CF0A1] hover:bg-[#22D36B]/25 cursor-pointer transition capitalize"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{user.diet}</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            aria-label="Log out"
            className="p-2 rounded-full bg-white/[0.06] hover:bg-red-500/20 border border-white/10 text-[#C9BFA9] hover:text-red-300 cursor-pointer transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Safe City + Diet Marquee */}
      <FoodMarquee items={marqueeItems} onPickPrompt={handleMarqueePick} />

      {/* Main 12-col Stage */}
      <main className="flex-1 min-h-0 p-3 sm:p-5 grid lg:grid-cols-12 gap-4 overflow-hidden max-w-[1600px] w-full mx-auto">
        <div className="lg:col-span-8 min-h-0 overflow-hidden">
          {tab === "chat" && (
            <ChatPanel
              user={user}
              suggestions={suggestions}
              safeDishes={safeDishes}
              onCartUpdated={(c) => handleCartUpdated(c)}
              onOrderPlaced={handleOrderPlaced}
              externalOrderToShow={latestOrder}
              externalPrompt={queuedPrompt}
            />
          )}
          {tab === "explore" && (
            <ExploreDrawer
              user={user}
              onCartUpdated={(c, dishName) => handleCartUpdated(c, { dishName, kind: "added" })}
              onBlocked={handleSafetyBlocked}
            />
          )}
          {tab === "orders" && (
            <div className="h-full overflow-y-auto space-y-4 pr-1">
              {orders.length === 0 ? (
                <div className="h-full rounded-3xl bg-[#171513] border border-white/10 flex flex-col items-center justify-center text-center p-10 space-y-3 shadow-2xl">
                  <div className="w-14 h-14 rounded-2xl bg-[#FFD13B]/15 text-[#FFD13B] flex items-center justify-center">
                    <Package className="w-7 h-7" />
                  </div>
                  <p className="font-display text-2xl text-[#FFF7EA]">No orders yet</p>
                  <p className="text-sm text-[#C9BFA9] max-w-sm">
                    Place your first order from the menu or Genie chat to follow it live right here.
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

        {/* Roomy Desktop Bag */}
        <div className="hidden lg:block lg:col-span-4 min-h-0 overflow-hidden">
          <CartPanel
            user={user}
            cart={cart}
            safeDishes={safeDishes}
            onCartUpdated={(c) => handleCartUpdated(c)}
            onOrderPlaced={handleOrderPlaced}
            onExpandFull={() => setBagDrawerOpen(true)}
            shakeKey={bagShakeKey}
          />
        </div>
      </main>

      {/* Mobile Sticky Bottom Cart Pill */}
      {(cart?.item_count ?? 0) > 0 && (
        <div className="lg:hidden fixed bottom-4 inset-x-4 z-30">
          <button
            type="button"
            onClick={() => setBagDrawerOpen(true)}
            className="w-full py-3.5 px-5 rounded-full bg-[#FFD13B] text-[#0D0C0B] shadow-2xl flex items-center justify-between font-bold text-sm cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="w-4 h-4" />
              {cart!.item_count} item{cart!.item_count === 1 ? "" : "s"} in bag
            </span>
            <span className="font-mono-num">
              {formatINR(cart!.total)} →
            </span>
          </button>
        </div>
      )}

      {/* Slide-Over Full-Height Bag Drawer */}
      {bagDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end"
          onClick={() => setBagDrawerOpen(false)}
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md h-full">
            <CartPanel
              user={user}
              cart={cart}
              safeDishes={safeDishes}
              onCartUpdated={(c) => handleCartUpdated(c)}
              onOrderPlaced={handleOrderPlaced}
              isDrawer
              onCloseDrawer={() => setBagDrawerOpen(false)}
              shakeKey={bagShakeKey}
            />
          </div>
        </div>
      )}

      {profileOpen && (
        <ProfileDrawer
          user={user}
          onClose={() => setProfileOpen(false)}
          onSaved={async (u) => {
            setUser(u);
            await loadUserWorkspace(u);
          }}
        />
      )}
    </div>
  );
}
