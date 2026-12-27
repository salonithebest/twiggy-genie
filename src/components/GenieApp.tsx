"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Compass,
  Flame,
  Loader2,
  LogOut,
  MapPin,
  MessageSquare,
  Package,
  ShieldCheck,
  ShoppingBag,
  UtensilsCrossed,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { ContextualSuggestionBundle } from "@/lib/suggestions";
import type { CartSummary, OrderRecord, PublicUser } from "@/lib/types";
import { formatINR } from "@/lib/utils";
import CartPanel from "./CartPanel";
import CartToast, { type CartToastData } from "./CartToast";
import ChatPanel from "./ChatPanel";
import CursorAroma from "./CursorAroma";
import DishSlideshow, { type SlideshowDish } from "./DishSlideshow";
import ExploreDrawer from "./ExploreDrawer";
import LandingTrailer from "./LandingTrailer";
import LocationPickerModal from "./LocationPickerModal";
import OrderTrackerCard from "./OrderTrackerCard";
import ProfileDrawer from "./ProfileDrawer";

type Tab = "chat" | "explore" | "orders";

const KNOWN_INDIA_CITIES = [
  "Kolkata",
  "Jaipur",
  "Ahmedabad",
  "Lucknow",
  "Chandigarh",
  "Kochi",
  "Indore",
  "Goa",
  "Surat",
  "Noida",
  "Gurugram",
  "Gurgaon",
  "Bhopal",
  "Patna",
  "Nagpur",
  "Vadodara",
  "Varanasi",
  "Coimbatore",
  "Kanpur",
  "Agra",
  "Mysuru",
  "Visakhapatnam",
  "Thane",
  "Navi Mumbai",
  "Bengaluru",
  "Bangalore",
  "Mumbai",
  "Delhi",
  "Hyderabad",
  "Pune",
  "Chennai",
];

function getDisplayCity(address: string | undefined, fallbackHub: string): string {
  if (!address) return fallbackHub;
  const lower = address.toLowerCase();
  for (const name of KNOWN_INDIA_CITIES) {
    if (lower.includes(name.toLowerCase())) return name;
  }
  const firstPart = address.split(",")[0]?.trim();
  if (firstPart && firstPart.length <= 22 && !/^\d/.test(firstPart)) {
    return firstPart;
  }
  return fallbackHub;
}

export default function GenieApp() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [booting, setBooting] = useState(true);
  const [tab, setTab] = useState<Tab>("chat");
  const [cart, setCart] = useState<CartSummary | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [suggestions, setSuggestions] = useState<ContextualSuggestionBundle | null>(null);
  const [safeDishes, setSafeDishes] = useState<SlideshowDish[]>([]);
  const [profileOpen, setProfileOpen] = useState(false);
  const [locationOpen, setLocationOpen] = useState(false);
  const [bagDrawerOpen, setBagDrawerOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [aromaOn, setAromaOn] = useState(true);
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

  const handleQuickAddFromSlide = async (dish: SlideshowDish) => {
    const res = await fetch("/api/cart/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dish_id: dish.id, quantity: 1 }),
    });
    const data = await res.json();
    if (!res.ok) {
      handleSafetyBlocked(dish.name, data.error || "Cannot add this item right now.");
      return;
    }
    handleCartUpdated(data, { dishName: dish.name, kind: "added" });
  };

  const handleAskGenieFromSlide = (dish: SlideshowDish) => {
    setTab("chat");
    setQueuedPrompt({
      id: Date.now(),
      text: `Tell me about ${dish.name} from ${dish.restaurant_name} and add it if it fits my diet`,
    });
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

  return (
    <div className="h-screen flex flex-col bg-[#FFFAF0] text-[#11110F] overflow-hidden relative">
      {/* Global aromatic smoke + pizza slice cursor trail */}
      <CursorAroma enabled={aromaOn} showPizzaPointer={aromaOn} />

      <CartToast
        toast={toast}
        onDismiss={() => setToast(null)}
        onViewCart={() => setBagDrawerOpen(true)}
      />

      {/* Pep Pals Floating Pill Navbar */}
      <header className="px-3 sm:px-5 pt-2.5 pb-2.5 bg-[#FF6500] border-b-[4px] border-[#11110F] shrink-0 z-20">
        <div className="max-w-[1680px] mx-auto px-3 sm:px-4 h-14 rounded-full bg-[#FFFAF0] comic-heavy comic-shadow-sm flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 shrink-0 min-w-0">
            <button
              type="button"
              onClick={() => setTab("chat")}
              className="flex items-center gap-2 shrink-0 cursor-pointer"
            >
              <div className="w-9 h-9 rounded-full bg-[#FF6500] comic-border flex items-center justify-center text-[#FFFAF0]">
                <UtensilsCrossed className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div className="leading-none hidden sm:block text-left">
                <div className="font-display text-lg tracking-tight text-[#11110F]">
                  TWIGGY<sup className="text-[9px] ml-0.5">TM</sup>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setLocationOpen(true)}
              title={
                getDisplayCity(user.address, user.city) !== user.city
                  ? `${user.address} (live menus served from ${user.city} hub)`
                  : user.address
              }
              aria-label="Pick delivery location on map"
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFC521]/45 hover:bg-[#FFC521] border-2 border-[#11110F] text-[11px] font-extrabold text-[#11110F] cursor-pointer transition max-w-[180px]"
            >
              <MapPin className="w-3.5 h-3.5 text-[#E23744] shrink-0" />
              <span className="truncate">{getDisplayCity(user.address, user.city)}</span>
            </button>
          </div>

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
              onClick={() => setAromaOn((v) => !v)}
              title={aromaOn ? "Disable pizza & smoke cursor" : "Enable pizza & smoke cursor"}
              aria-label={aromaOn ? "Disable pizza and aroma smoke cursor" : "Enable pizza and aroma smoke cursor"}
              className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border-2 border-[#11110F] text-[11px] font-extrabold cursor-pointer transition ${
                aromaOn
                  ? "bg-[#FF6500] text-[#FFFAF0]"
                  : "bg-[#FFFAF0] text-[#11110F] hover:bg-[#FFC521]"
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Aroma</span>
            </button>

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

      {/* Main 2027-coded Side-by-Side Stage (Slideshow + Chat + Bag on Chat tab!) */}
      <main className="flex-1 min-h-0 p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 overflow-hidden max-w-[1680px] w-full mx-auto bg-[#FFFAF0]">
        {tab === "chat" ? (
          <>
            {/* Left Showcase Section: One-by-one 2027 Dish Slideshow with floating chillies & steam */}
            <div className="hidden lg:block lg:col-span-5 xl:col-span-4 min-h-0 overflow-hidden">
              <DishSlideshow
                dishes={safeDishes}
                city={user.city}
                diet={user.diet}
                onAddToCart={handleQuickAddFromSlide}
                onAskGenie={handleAskGenieFromSlide}
              />
            </div>

            {/* Center/Right Focused Section: Genie Chat */}
            <div className="lg:col-span-7 xl:col-span-5 min-h-0 overflow-hidden">
              <ChatPanel
                user={user}
                suggestions={suggestions}
                safeDishes={safeDishes}
                onCartUpdated={(c) => handleCartUpdated(c)}
                onOrderPlaced={handleOrderPlaced}
                externalOrderToShow={latestOrder}
                externalPrompt={queuedPrompt}
              />
            </div>

            {/* Always-visible Desktop Bag on xl screens (drawer on lg/mobile) */}
            <div className="hidden xl:block xl:col-span-3 min-h-0 overflow-hidden">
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
          </>
        ) : (
          <>
            <div className="lg:col-span-8 xl:col-span-9 min-h-0 overflow-hidden">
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

            <div className="hidden lg:block lg:col-span-4 xl:col-span-3 min-h-0 overflow-hidden">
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
          </>
        )}
      </main>

      {/* Mobile Sticky Bottom Cart Pill */}
      {(cart?.item_count ?? 0) > 0 && (
        <div className="xl:hidden fixed bottom-4 inset-x-4 z-30 lg:left-auto lg:right-5 lg:w-72">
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
              {formatINR(cart!.total)} →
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

      {locationOpen && (
        <LocationPickerModal
          currentCity={user.city}
          currentAddress={user.address}
          onClose={() => setLocationOpen(false)}
          onConfirm={async ({ city: nextCity, address: nextAddress, label }) => {
            const res = await fetch("/api/auth/me", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ city: nextCity, address: nextAddress }),
            });
            if (res.ok) {
              const data = await res.json();
              setUser(data.user);
              await loadUserWorkspace(data.user);
              const shown = label || getDisplayCity(nextAddress, nextCity);
              showToast({
                dishName: `Location set to ${shown}`,
                itemCount: cart?.item_count ?? 0,
                total: cart?.total ?? 0,
                kind: "added",
                message:
                  shown.toLowerCase() === nextCity.toLowerCase()
                    ? `Live kitchens in ${nextCity}`
                    : `${nextAddress} · served via ${nextCity} hub`,
              });
            }
          }}
        />
      )}
    </div>
  );
}
