"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Clock, Flame, Loader2, Search, ShieldAlert, Star } from "lucide-react";
import { getCuisineImage, getDishImage } from "@/lib/food-images";
import type { AnnotatedDish, CartSummary, PublicUser, SafeRestaurant } from "@/lib/types";
import { formatINR } from "@/lib/utils";

interface ExploreDrawerProps {
  user: PublicUser;
  onCartUpdated: (cart: CartSummary, dishName?: string) => void;
  onBlocked?: (dishName: string, message: string) => void;
}

const CUISINES = [
  "All",
  "South Indian",
  "North Indian",
  "Biryani",
  "Chinese",
  "Street Food",
  "Healthy",
  "Desserts",
  "Seafood",
];

function FssaiDot({ vegType }: { vegType: "veg" | "egg" | "nonveg" }) {
  if (vegType === "veg") return <span className="fssai-veg" title="Vegetarian" aria-label="Vegetarian" />;
  if (vegType === "egg") return <span className="fssai-egg" title="Contains egg" aria-label="Contains egg" />;
  return <span className="fssai-nonveg" title="Non-vegetarian" aria-label="Non-vegetarian" />;
}

export default function ExploreDrawer({
  user,
  onCartUpdated,
  onBlocked,
}: ExploreDrawerProps) {
  const [restaurants, setRestaurants] = useState<(SafeRestaurant & { safe_dish_count: number })[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [cuisine, setCuisine] = useState("All");
  const [openOnly, setOpenOnly] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [menuDishes, setMenuDishes] = useState<AnnotatedDish[]>([]);
  const [selectedRest, setSelectedRest] = useState<SafeRestaurant | null>(null);
  const [menuLoading, setMenuLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    params.set("city", user.city);
    if (q.trim()) params.set("q", q.trim());
    if (cuisine !== "All") params.set("cuisine", cuisine);
    if (openOnly) params.set("open_only", "true");
    if (user.diet === "veg" || user.diet === "jain") params.set("veg_only", "true");
    if (user.diet === "jain") params.set("jain_only", "true");
    params.set("limit", "40");

    fetch(`/api/restaurants?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        const rows = d.restaurants ?? [];
        setRestaurants(rows);
        if (rows.length > 0 && !selectedId) {
          void openMenu(rows[0].id);
        }
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, cuisine, openOnly, user.city, user.diet]);

  async function openMenu(id: string) {
    setSelectedId(id);
    setMenuLoading(true);
    setFeedback(null);
    const res = await fetch(`/api/restaurants/${id}/menu`);
    const data = await res.json();
    if (res.ok) {
      setSelectedRest(data.restaurant);
      const all = (data.dishes ?? []) as AnnotatedDish[];
      setMenuDishes(
        user.diet === "jain" || user.diet === "veg"
          ? all.filter((d) => d.safe_for_user)
          : all
      );
    }
    setMenuLoading(false);
  }

  async function handleAdd(dishId: string, dishName: string) {
    setFeedback(null);
    const res = await fetch("/api/cart/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dish_id: dishId, quantity: 1 }),
    });
    const data = await res.json();
    if (!res.ok) {
      const msg = data.error || "Cannot add this item right now.";
      setFeedback({ type: "err", text: msg });
      onBlocked?.(dishName, msg);
      return;
    }
    onCartUpdated(data, dishName);
    setFeedback({ type: "ok", text: `Added ${dishName} to your bag.` });
  }

  return (
    <div className="h-full flex flex-col gap-3.5 overflow-hidden">
      {/* Pep Pals × Zomato Filter Toolbar */}
      <div className="rounded-3xl bg-[#FFFFFF] comic-heavy comic-shadow-sm p-4 space-y-3 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFC521] border-2 border-[#11110F] text-[10px] font-extrabold uppercase tracking-wider text-[#11110F]">
              {user.city} only · {user.diet} safe
            </div>
            <h2 className="font-display text-xl sm:text-2xl text-[#11110F] leading-tight mt-1">
              Restaurants &amp; menus
            </h2>
          </div>

          <div className="flex items-center gap-2 flex-1 max-w-md min-w-[200px]">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#5A5344] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                aria-label="Search kitchens or dishes"
                placeholder={`Search ${user.city} kitchens or dishes...`}
                className="w-full pl-10 pr-4 py-2 rounded-full bg-[#FFFAF0] border-2 border-[#11110F] text-sm font-semibold text-[#11110F] placeholder:text-[#8A806E] focus:outline-none focus:bg-white"
              />
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3.5 py-2 rounded-full bg-[#FFFAF0] border-2 border-[#11110F] cursor-pointer whitespace-nowrap hover:bg-[#5AC52F]/20 transition">
              <input
                type="checkbox"
                checked={openOnly}
                onChange={(e) => setOpenOnly(e.target.checked)}
                className="accent-[#0F8A3B]"
              />
              Open now
            </label>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Cuisine filter">
          {CUISINES.map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={cuisine === c}
              onClick={() => setCuisine(c)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border-2 border-[#11110F] transition cursor-pointer ${
                cuisine === c
                  ? "bg-[#E23744] text-[#FFFAF0] shadow-[2px_2px_0_#11110F]"
                  : "bg-[#FFFAF0] text-[#11110F] hover:bg-[#FFC521]"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Split View: Zomato restaurant cards + menu */}
      <div className="flex-1 min-h-0 grid lg:grid-cols-12 gap-4 overflow-hidden">
        {/* Left: Kitchens list */}
        <div className="lg:col-span-4 overflow-y-auto space-y-2.5 pr-1 pb-2">
          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs font-bold text-[#FF6500]">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading {user.city} kitchens...
            </div>
          ) : restaurants.length === 0 ? (
            <div className="p-6 rounded-3xl bg-[#FFFFFF] comic-border comic-shadow-sm text-center">
              <p className="font-display text-lg text-[#11110F]">No kitchens matched</p>
              <p className="text-xs font-medium text-[#5A5344] mt-1">
                Try a different cuisine or search term.
              </p>
            </div>
          ) : (
            restaurants.map((r) => {
              const selected = selectedId === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => void openMenu(r.id)}
                  className={`w-full text-left p-2.5 rounded-2xl border-[3px] border-[#11110F] flex items-center gap-3 cursor-pointer transition ${
                    selected
                      ? "bg-[#FFC521] text-[#11110F] shadow-[4px_4px_0_#11110F] -translate-y-0.5"
                      : "bg-[#FFFFFF] text-[#11110F] hover:bg-[#FFF5E2] hover:shadow-[3px_3px_0_#11110F]"
                  }`}
                >
                  <div className="relative shrink-0">
                    <img
                      src={getCuisineImage(r.cuisine)}
                      alt={r.name}
                      loading="lazy"
                      className="w-16 h-16 rounded-xl object-cover border-2 border-[#11110F]"
                    />
                    {!r.is_open && (
                      <span className="absolute inset-0 rounded-xl bg-[#11110F]/65 flex items-center justify-center text-[9px] font-extrabold uppercase text-[#FFFAF0]">
                        Closed
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="font-extrabold text-sm leading-tight line-clamp-2">
                      {r.name}
                    </div>
                    <div className="text-[11px] font-semibold text-[#5A5344] truncate">
                      {r.cuisine}
                    </div>
                    <div className="flex items-center gap-2 font-mono-num text-[11px] font-bold">
                      {/* Zomato signature green rating badge */}
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#24963F] text-white text-[10px] font-extrabold">
                        {r.rating} <Star className="w-2.5 h-2.5 fill-white" />
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[#11110F]">
                        <Clock className="w-3 h-3 text-[#FF6500]" /> {r.eta_minutes}m
                      </span>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right: Zomato-style Restaurant Header + Horizontal Dish Rows */}
        <div className="lg:col-span-8 overflow-y-auto rounded-3xl bg-[#FFFFFF] comic-heavy comic-shadow-sm">
          {menuLoading || !selectedRest ? (
            <div className="h-full flex items-center justify-center py-16 text-xs font-bold text-[#FF6500] gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading delicious menu...
            </div>
          ) : (
            <div>
              {/* Restaurant Hero Banner */}
              <div className="relative h-44 overflow-hidden border-b-[3px] border-[#11110F]">
                <img
                  src={getCuisineImage(selectedRest.cuisine)}
                  alt={selectedRest.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#11110F]/85 via-[#11110F]/30 to-transparent" />

                <div className="absolute top-3 right-3 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#24963F] border-2 border-[#11110F] text-white font-mono-num text-xs font-extrabold shadow-[2px_2px_0_#11110F]">
                    {selectedRest.rating} <Star className="w-3 h-3 fill-white" />
                  </span>
                </div>

                <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#11110F] text-[#FFC521] text-[10px] font-extrabold uppercase tracking-wider">
                      {selectedRest.cuisine} · {selectedRest.city}
                    </span>
                    <h3 className="font-display text-2xl sm:text-3xl leading-tight text-[#FFFAF0] mt-1">
                      {selectedRest.name}
                    </h3>
                  </div>

                  <span
                    className={`font-mono-num text-xs font-extrabold px-3 py-1 rounded-full border-2 border-[#11110F] shadow-[2px_2px_0_#11110F] ${
                      selectedRest.is_open
                        ? "bg-[#5AC52F] text-[#11110F]"
                        : "bg-[#FE1701] text-[#FFFAF0]"
                    }`}
                  >
                    {selectedRest.is_open
                      ? selectedRest.eta_minutes < 30
                        ? `Under 30 mins (${selectedRest.eta_minutes}m)`
                        : `${selectedRest.eta_minutes} mins`
                      : "Closed now"}
                  </span>
                </div>
              </div>

              <div className="p-4 sm:p-5 space-y-4">
                {selectedRest.injection_detected && (
                  <div className="flex items-start gap-2 p-3 rounded-2xl bg-[#FFF3CD] border-2 border-[#11110F] text-xs font-bold text-[#11110F]">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-[#FF6500]" />
                    <span>Suspicious text was stripped from this restaurant&apos;s listing for your safety.</span>
                  </div>
                )}

                {feedback && (
                  <div
                    className={`px-3.5 py-2.5 rounded-2xl text-xs font-extrabold border-2 border-[#11110F] ${
                      feedback.type === "ok"
                        ? "bg-[#E7F9E0] text-[#0F6E2A]"
                        : "bg-[#FFE5E5] text-[#B31924]"
                    }`}
                  >
                    {feedback.text}
                  </div>
                )}

                {menuDishes.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-[#FFFAF0] border-2 border-[#11110F] text-center">
                    <p className="font-display text-lg text-[#11110F]">No safe dishes here</p>
                    <p className="text-xs font-medium text-[#5A5344] mt-1">
                      Nothing at this kitchen matches your {user.diet} profile and allergen rules.
                    </p>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center justify-between mb-2 pb-2 border-b-2 border-[#F3EAD6]">
                      <span className="font-display text-base text-[#11110F]">
                        Recommended ({menuDishes.length})
                      </span>
                      <span className="text-[11px] font-bold text-[#5A5344]">
                        {user.diet}-checked menu
                      </span>
                    </div>

                    {/* Signature Zomato horizontal menu rows with overlapping ADD + button */}
                    <div className="divide-y-2 divide-dashed divide-[#E5DAC2]">
                      {menuDishes.map((d) => (
                        <article
                          key={d.id}
                          className={`py-4 flex items-start justify-between gap-4 transition ${
                            !d.safe_for_user ? "opacity-80" : ""
                          }`}
                        >
                          {/* Left: FSSAI dot, dish title (2-line wrap), price, spice, tags */}
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <FssaiDot vegType={d.veg_type} />
                              {d.jain_friendly && (
                                <span className="px-1.5 py-0.5 rounded bg-[#E7F9E0] border border-[#0F8A3B] text-[9px] font-extrabold uppercase text-[#0F8A3B]">
                                  Jain
                                </span>
                              )}
                              {d.spice_level >= 4 && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#FFF0E5] border border-[#FF6500] text-[9px] font-extrabold uppercase text-[#C94B00]">
                                  <Flame className="w-2.5 h-2.5" /> Spicy
                                </span>
                              )}
                            </div>

                            <h4 className="text-base font-extrabold leading-snug text-[#11110F] line-clamp-2">
                              {d.name}
                            </h4>

                            <div className="font-mono-num text-sm font-extrabold text-[#11110F]">
                              {formatINR(d.price)}
                            </div>

                            <div className="flex items-center gap-3 text-[11px] font-bold text-[#5A5344]">
                              <span className="inline-flex items-center gap-1">
                                <Flame className="w-3 h-3 text-[#FF6500]" />
                                Spice {d.spice_level}/5
                              </span>
                              <span className="inline-flex items-center gap-1 font-mono-num">
                                <Clock className="w-3 h-3 text-[#0F8A3B]" />
                                {d.eta_minutes}m
                              </span>
                            </div>

                            {d.allergens && d.allergens.length > 0 && (
                              <p className="text-[10px] font-semibold text-[#7A705E]">
                                Contains: {d.allergens.join(", ")}
                              </p>
                            )}

                            {!d.safe_for_user && (
                              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FFE5E5] border border-[#E23744] text-[10px] font-extrabold text-[#B31924]">
                                <ShieldAlert className="w-3 h-3" />
                                {d.blocked_reasons[0]}
                              </div>
                            )}
                          </div>

                          {/* Right: Appetizing square photo with overlapping Zomato ADD + button */}
                          <div className="relative w-28 sm:w-32 shrink-0 pb-3.5">
                            <img
                              src={getDishImage(d.name, selectedRest.cuisine)}
                              alt={d.name}
                              loading="lazy"
                              className="w-28 h-24 sm:w-32 sm:h-28 rounded-2xl object-cover border-[3px] border-[#11110F] shadow-[3px_3px_0_#11110F]"
                            />
                            <button
                              type="button"
                              onClick={() => void handleAdd(d.id, d.name)}
                              className={`pal-btn absolute bottom-0 left-1/2 -translate-x-1/2 px-4 py-1 rounded-xl text-xs font-extrabold uppercase tracking-wide whitespace-nowrap cursor-pointer ${
                                !selectedRest.is_open
                                  ? "bg-[#E5DAC2] text-[#5A5344]"
                                  : d.safe_for_user
                                  ? "bg-[#FFFFFF] hover:bg-[#FFC521] text-[#E23744] hover:text-[#11110F]"
                                  : "bg-[#FFE5E5] text-[#B31924]"
                              }`}
                            >
                              {!selectedRest.is_open
                                ? "Closed"
                                : d.safe_for_user
                                ? "ADD +"
                                : "Blocked"}
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
