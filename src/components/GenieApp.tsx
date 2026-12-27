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
      <div className="min-h-screen flex items-center justify-center bg-[#FF6500] text-[#FFFAF0] font-display text-xl gap-3">
        <Loader2 className="w-6 h-6 animate-spin" /> Warming up the pans...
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
    <div className="h-screen flex flex-col bg-[#FFFAF0] text-[#11110F] overflow-hidden relative">
      <CartToast
        toast={toast}
        onDismiss={() => setToast(null)}
        onViewCart={() => setBagDrawerOpen(true)}
      />

      {/* Pep Pals Floating Pill Navbar */}
      <header className="px-3 sm:px-5 pt-2.5 pb-2 bg-[#FF6500] shrink-0 z-20">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-4 h-14 rounded-full bg-[#FFFAF0] comic-heavy comic-shadow-sm flex items-center justify-between gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setTab("chat")}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-[#FF6500] comic-border flex items-center justify-center text-[#FFFAF0]">
              <UtensilsCrossed className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div className="leading-none hidden sm:block text-left">
              <div className="font-display text-lg tracking-tight text-[#11110F]">
                TWIGGY<sup className="text-[9px] ml-0.5">TM</sup>
              </div>
              <div className="text-[10px] text-[#5A5344] font-bold mt-0.5">
                {user.city} · live kitchens
              </div>
            </div>
          </button>

          {/* Pill Tab Switcher */}
          <nav
            className="flex items-center gap-1 p-1 rounded-full bg-[#F3EAD6] border-2 border-[#11110F]"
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
                  className={`px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition ${
                    tab === t.id
                      ? "bg-[#11110F] text-[#FFFAF0]"
                      : "text-[#11110F] hover:bg-[#FFC521]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">{t.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSoundOn((s) => !s)}
              aria-label={soundOn ? "Mute sound" : "Enable sound"}
              className="hidden sm:inline-flex p-2 rounded-full bg-[#FFFAF0] hover:bg-[#FFC521] border-2 border-[#11110F] text-[#11110F] cursor-pointer transition"
            >
              {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => setBagDrawerOpen(true)}
              aria-label={`Open bag with ${cart?.item_count ?? 0} items`}
              className={`px-3 sm:px-3.5 py-1.5 rounded-full font-mono-num text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer border-2 border-[#11110F] transition ${
                (cart?.item_count ?? 0) > 0
                  ? "bg-[#FFC521] text-[#11110F] shadow-[2px_2px_0_#11110F]"
                  : "bg-[#FFFAF0] text-[#11110F] hover:bg-[#FFC521]"
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{cart?.item_count ?? 0}</span>
              {(cart?.total ?? 0) > 0 && (
                <span className="hidden sm:inline border-l-2 border-[#11110F]/30 pl-2">
                  {formatINR(cart!.total)}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#5AC52F] border-2 border-[#11110F] text-xs font-extrabold text-[#11110F] hover:brightness-105 cursor-pointer transition capitalize"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{user.diet}</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              className="p-2 rounded-full bg-[#FFFAF0] hover:bg-[#FE1701] hover:text-[#FFFAF0] border-2 border-[#11110F] text-[#11110F] cursor-pointer transition"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Safe City + Diet Marquee */}
      <FoodMarquee items={marqueeItems} onPickPrompt={handleMarqueePick} />

      {/* Main 12-col Stage */}
      <main className="flex-1 min-h-0 p-3 sm:p-4 grid lg:grid-cols-12 gap-4 overflow-hidden max-w-[1600px] w-full mx-auto bg-[#FFFAF0]">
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
            <div className="h-full overflow-y-auto space-y-4 pr-1 pb-4">
              {orders.length === 0 ? (
                <div className="h-full rounded-3xl bg-[#FFFFFF] comic-heavy comic-shadow flex flex-col items-center justify-center text-center p-10 space-y-3">
                  <div className="w-16 h-16 rounded-full bg-[#FFC521] comic-border flex items-center justify-center text-[#11110F]">
                    <Package className="w-8 h-8" />
                  </div>
                  <p className="font-display text-2xl text-[#11110F]">No orders yet!</p>
                  <p className="text-sm font-medium text-[#5A5344] max-w-sm">
                    Pick a delicious dish from the Menu or ask Genie to build your plate.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab("explore")}
                    className="pal-btn px-6 py-2.5 rounded-full bg-[#FF6500] text-[#FFFAF0] font-display text-sm cursor-pointer"
                  >
                    Browse kitchens
                  </button>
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
            className="pal-btn w-full py-3.5 px-5 rounded-full bg-[#E23744] text-[#FFFAF0] flex items-center justify-between font-extrabold text-sm cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="w-4 h-4" />
              {cart!.item_count} item{cart!.item_count === 1 ? "" : "s"} in bag
            </span>
            <span className="font-mono-num">
              {formatINR(cart!.total)} · View bag →
            </span>
          </button>
        </div>
      )}

      {/* Slide-Over Full-Height Bag Drawer */}
      {bagDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#11110F]/60 backdrop-blur-sm flex justify-end"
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
