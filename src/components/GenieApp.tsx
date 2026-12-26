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

  // Pause animations when tab is hidden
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

  // Load city + diet + allergen + budget filtered catalog strictly matching profile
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
      dishName: `Order ${order.id} placed.`,
      itemCount: 0,
      total: order.total,
      kind: "added",
      message: `Runtime ${order.eta_minutes} mins`,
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
      <div className="min-h-screen flex items-center justify-center bg-[#0A0A0A] font-mono-num text-sm text-[#FFD60A] gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Twiggy...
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
    <div className="h-screen flex flex-col cinema-grade text-[#FFF4E0] overflow-hidden relative">
      <div className="film-grain" aria-hidden="true" />

      <CartToast
        toast={toast}
        onDismiss={() => setToast(null)}
        onViewCart={() => setBagDrawerOpen(true)}
      />

      {/* Sharp Cinema Header */}
      <header className="px-3 sm:px-6 h-16 bg-[#0A0A0A] border-b-2 border-[#2A3136] flex items-center justify-between gap-2 shrink-0 z-20">
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="w-8 h-8 bg-[#FF4D12] border-2 border-[#FFF4E0] flex items-center justify-center font-display text-lg text-[#0A0A0A]">
            T
          </span>
          <div className="leading-none hidden sm:block">
            <div className="font-display text-2xl tracking-wide">
              TWIGGY<span className="text-[#FF4D12]">.</span>
            </div>
            <div className="font-mono-num text-[10px] text-[#FFD60A] uppercase">
              {user.city} · now showing
            </div>
          </div>
        </div>

        {/* Sharp Square Tab Switcher */}
        <nav className="flex items-center gap-1" aria-label="Main sections">
          {[
            { id: "chat" as Tab, label: "Chat", icon: MessageSquare },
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
                className={`px-3 py-1.5 border-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition ${
                  tab === t.id
                    ? "bg-[#FFD60A] text-[#0A0A0A] border-[#0A0A0A] shadow-hard"
                    : "bg-[#12171A] text-[#FFF4E0] border-[#2A3136] hover:border-[#FFD60A]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{t.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            aria-label={soundOn ? "Mute sound" : "Enable sound"}
            className="hidden sm:inline-flex p-2 bg-[#12171A] border-2 border-[#2A3136] hover:border-[#FFD60A] text-[#FFF4E0] cursor-pointer"
          >
            {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => setBagDrawerOpen(true)}
            aria-label={`Open bag with ${cart?.item_count ?? 0} items`}
            className={`px-3 py-1.5 border-2 font-mono-num text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              (cart?.item_count ?? 0) > 0
                ? "bg-[#FFD60A] text-[#0A0A0A] border-[#0A0A0A] shadow-hard"
                : "bg-[#12171A] text-[#FFF4E0] border-[#2A3136] hover:border-[#FFD60A]"
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{cart?.item_count ?? 0}</span>
            {(cart?.total ?? 0) > 0 && (
              <span className="hidden sm:inline border-l border-[#0A0A0A] pl-1.5">
                {formatINR(cart!.total)}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#072128] border-2 border-[#C8FF00] font-mono-num text-[11px] font-bold uppercase text-[#C8FF00] hover:bg-[#C8FF00] hover:text-[#0A0A0A] cursor-pointer transition"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{user.diet}</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            aria-label="Log out"
            className="p-2 bg-[#12171A] border-2 border-[#2A3136] hover:border-[#FF4D12] text-[#FFF4E0] hover:text-[#FF4D12] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Safe City+Diet Poster Marquee */}
      <FoodMarquee items={marqueeItems} onPickPrompt={handleMarqueePick} />

      {/* Main 12-column Stage */}
      <main className="flex-1 min-h-0 p-3 sm:p-4 grid lg:grid-cols-12 gap-4 overflow-hidden max-w-[1600px] w-full mx-auto">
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
                <div className="h-full bg-[#12171A] border-2 border-[#FF4D12] shadow-hard-orange flex flex-col items-center justify-center text-center p-8">
                  <p className="font-display text-3xl text-[#FFD60A]">
                    scene not found. try a different craving.
                  </p>
                  <p className="text-xs text-[#D1C4AC] mt-2">
                    Place your first order to watch the live film-strip tracker roll.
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
            onCartUpdated={(c) => handleCartUpdated(c)}
            onOrderPlaced={handleOrderPlaced}
            onExpandFull={() => setBagDrawerOpen(true)}
            shakeKey={bagShakeKey}
          />
        </div>
      </main>

      {/* Mobile Sticky Bottom Cart Bar */}
      {(cart?.item_count ?? 0) > 0 && (
        <div className="lg:hidden fixed bottom-3 inset-x-3 z-30">
          <button
            type="button"
            onClick={() => setBagDrawerOpen(true)}
            className="w-full py-3 px-4 bg-[#FFD60A] text-[#0A0A0A] border-2 border-[#0A0A0A] shadow-hard flex items-center justify-between font-display text-lg cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="w-4 h-4" />
              {cart!.item_count} IN BAG
            </span>
            <span className="font-mono-num text-sm font-bold">
              {formatINR(cart!.total)} · OPEN
            </span>
          </button>
        </div>
      )}

      {/* Full-Height Slide-Over Bag Drawer */}
      {bagDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex justify-end"
          onClick={() => setBagDrawerOpen(false)}
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md h-full">
            <CartPanel
              user={user}
              cart={cart}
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
