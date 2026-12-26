"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Compass,
  Loader2,
  LogOut,
  MessageSquare,
  Package,
  ShieldCheck,
} from "lucide-react";
import type { ContextualSuggestionBundle } from "@/lib/suggestions";
import type { CartSummary, OrderRecord, PublicUser } from "@/lib/types";
import AuthModal from "./AuthModal";
import CartPanel from "./CartPanel";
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
  const [latestOrder, setLatestOrder] = useState<OrderRecord | null>(null);
  const [queuedPrompt, setQueuedPrompt] = useState<{ id: number; text: string } | null>(null);

  const loadUserWorkspace = useCallback(async () => {
    const [cRes, oRes, sRes] = await Promise.all([
      fetch("/api/cart"),
      fetch("/api/orders"),
      fetch("/api/suggestions"),
    ]);
    if (cRes.ok) setCart(await cRes.json());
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
    setOrders([]);
    setSuggestions(null);
    setLatestOrder(null);
  };

  const handleOrderPlaced = (order: OrderRecord) => {
    setLatestOrder(order);
    setOrders((prev) => [order, ...prev.filter((o) => o.id !== order.id)]);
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
      <div className="min-h-screen flex items-center justify-center bg-[#0B0D0B] text-sm font-bold text-[#FFC900] gap-2">
        <Loader2 className="w-5 h-5 animate-spin" /> Heating up the grill...
      </div>
    );
  }

  if (!user) {
    return <AuthModal onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="h-screen flex flex-col bg-[#0B0D0B] text-[#FFF7E6] overflow-hidden relative">
      {/* Bold Chunky Obsidian Navbar */}
      <header className="px-4 sm:px-6 h-16 bg-[#101310] border-b-2 border-[#232923] flex items-center justify-between gap-3 shrink-0 z-20">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-[#FFC900] border-2 border-[#0B0D0B] chunky-btn flex items-center justify-center text-xl">
            🍔
          </div>
          <div className="leading-none">
            <div className="font-display text-xl font-extrabold tracking-tight">
              twiggy<span className="text-[#FFC900]">.</span>
            </div>
            <div className="text-[10px] text-[#8E9B91] font-bold uppercase tracking-wider mt-0.5">
              {user.city} · Fresh & Fast
            </div>
          </div>
        </div>

        {/* Center Chunky Tabs */}
        <nav className="flex items-center gap-1.5 p-1 rounded-2xl bg-[#0B0D0B] border-2 border-[#232923]">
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
                className={`px-3.5 py-1.5 rounded-xl text-xs font-black inline-flex items-center gap-1.5 transition cursor-pointer ${
                  tab === t.id
                    ? "bg-[#FFC900] text-[#0B0D0B] border border-[#0B0D0B] shadow-sm"
                    : "text-[#A3B0A6] hover:text-[#FFF7E6]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Profile Pill & Logout */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#182219] border-2 border-[#00C853]/60 text-[11px] font-black text-[#FFF7E6] hover:border-[#FFC900] transition cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[#00C853]" />
            <span className="capitalize">{user.diet}</span>
            {user.allergens.length > 0 && (
              <span className="hidden md:inline text-[#FFC900]">
                · No {user.allergens.join(", ")}
              </span>
            )}
            <span className="hidden lg:inline text-[#8E9B91]">· ₹{user.default_budget}</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            title="Log out"
            className="p-2 rounded-xl border-2 border-[#232923] bg-[#161A16] text-[#A3B0A6] hover:text-[#FFC900] hover:border-[#FFC900] transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Always-visible continuous scrolling food ribbon */}
      <div className="bg-[#070907] border-b-2 border-[#1F251F] px-2 py-1 shrink-0">
        <FoodMarquee variant="slim" onPickPrompt={handleMarqueePick} />
      </div>

      {/* Main Content */}
      <main className="flex-1 min-h-0 p-3 sm:p-4 grid lg:grid-cols-12 gap-4 overflow-hidden max-w-[1540px] w-full mx-auto">
        <div className="lg:col-span-8 xl:col-span-9 min-h-0 overflow-hidden">
          {tab === "chat" && (
            <ChatPanel
              user={user}
              suggestions={suggestions}
              onCartUpdated={setCart}
              onOrderPlaced={handleOrderPlaced}
              externalOrderToShow={latestOrder}
              externalPrompt={queuedPrompt}
            />
          )}
          {tab === "explore" && (
            <ExploreDrawer userCity={user.city} onCartUpdated={setCart} />
          )}
          {tab === "orders" && (
            <div className="h-full overflow-y-auto space-y-3 pr-1">
              {orders.length === 0 ? (
                <div className="h-full bg-[#141714] border-2 border-[#262D26] rounded-[28px] flex flex-col items-center justify-center text-center p-8 text-[#9AA89D] chunky-card">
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

        {/* Live Dark Cart Sidebar */}
        <div className="hidden lg:block lg:col-span-4 xl:col-span-3 min-h-0 overflow-hidden">
          <CartPanel
            user={user}
            cart={cart}
            onCartUpdated={setCart}
            onOrderPlaced={handleOrderPlaced}
          />
        </div>
      </main>

      {/* Playful bouncing mini-burger companion moving across every section! */}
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
