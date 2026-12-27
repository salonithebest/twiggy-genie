"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Clock, Flame, Loader2, Plus, Search, Star } from "lucide-react";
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
      {/* Rounded filter toolbar */}
      <div className="rounded-3xl bg-[#171513]/95 border border-white/[0.09] p-4 space-y-3 shrink-0 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#FFD13B]">
              {user.city} only · {user.diet} safe
            </div>
            <h2 className="font-display text-xl text-[#FFF7EA] leading-tight">
              Explore kitchens
            </h2>
          </div>

          <div className="flex items-center gap-2 flex-1 max-w-md min-w-[200px]">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#9D9380] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                aria-label="Search kitchens or dishes"
                placeholder={`Search ${user.city} kitchens or dishes...`}
                className="w-full pl-10 pr-4 py-2 rounded-2xl bg-[#0F0E0C] border border-white/10 focus:border-[#FFD13B]/60 text-sm text-[#FFF7EA] placeholder:text-[#8E8574]"
              />
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-2xl bg-[#0F0E0C] border border-white/10 cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={openOnly}
                onChange={(e) => setOpenOnly(e.target.checked)}
                className="accent-[#FFD13B]"
              />
              Open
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
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                cuisine === c
                  ? "bg-[#FFD13B] text-[#0D0C0B] shadow-md"
                  : "bg-white/[0.06] text-[#C9BFA9] hover:text-[#FFF7EA] hover:bg-white/[0.1]"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Split view */}
      <div className="flex-1 min-h-0 grid lg:grid-cols-12 gap-4 overflow-hidden">
        <div className="lg:col-span-4 overflow-y-auto space-y-2.5 pr-1">
          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs text-[#FFD13B]">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading {user.city}...
            </div>
          ) : restaurants.length === 0 ? (
            <div className="p-6 rounded-3xl bg-[#171513] border border-white/10 text-center">
              <p className="font-display text-lg text-[#FFD13B]">No kitchens matched</p>
              <p className="text-xs text-[#C9BFA9] mt-1">Try a different cuisine or search term.</p>
            </div>
          ) : (
            restaurants.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => void openMenu(r.id)}
                className={`w-full text-left p-2.5 rounded-2xl border flex items-center gap-3 cursor-pointer transition ${
                  selectedId === r.id
                    ? "bg-[#FFD13B] text-[#0D0C0B] border-[#FFD13B] shadow-lg"
                    : "bg-[#171513] text-[#FFF7EA] border-white/[0.08] hover:border-[#FFD13B]/50"
                }`}
              >
                <img
                  src={getCuisineImage(r.cuisine)}
                  alt={r.name}
                  loading="lazy"
                  className="w-14 h-14 rounded-xl object-cover shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm leading-tight line-clamp-2">{r.name}</div>
                  <div
                    className={`font-mono-num text-[11px] font-semibold mt-0.5 flex items-center gap-2 ${
                      selectedId === r.id ? "text-[#0D0C0B]/80" : "text-[#C9BFA9]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-0.5">
                      <Star className="w-3 h-3" /> {r.rating}
                    </span>
                    <span className="inline-flex items-center gap-0.5">
                      <Clock className="w-3 h-3" /> {r.eta_minutes}m
                    </span>
                    {!r.is_open && (
                      <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[9px]">
                        Closed
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-8 overflow-y-auto rounded-3xl bg-[#171513] border border-white/[0.09] shadow-2xl">
          {menuLoading || !selectedRest ? (
            <div className="h-full flex items-center justify-center py-16 text-xs text-[#FFD13B] gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading menu...
            </div>
          ) : (
            <div>
              <div className="relative h-40 overflow-hidden">
                <img
                  src={getCuisineImage(selectedRest.cuisine)}
                  alt={selectedRest.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#171513] via-[#171513]/45 to-transparent" />
                <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-2">
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-black/80 text-[#FFD13B] text-[10px] font-bold uppercase tracking-wider">
                      {selectedRest.cuisine} · {selectedRest.city}
                    </span>
                    <h3 className="font-display text-2xl sm:text-3xl leading-tight text-[#FFF7EA] mt-1">
                      {selectedRest.name}
                    </h3>
                  </div>
                  <span
                    className={`font-mono-num text-xs font-bold px-3 py-1 rounded-full ${
                      selectedRest.is_open
                        ? "bg-[#22D36B] text-[#0D0C0B]"
                        : "bg-red-600 text-white"
                    }`}
                  >
                    {selectedRest.is_open
                      ? selectedRest.eta_minutes < 30
                        ? `Under 30 mins (${selectedRest.eta_minutes}m)`
                        : `${selectedRest.eta_minutes} mins`
                      : "Closed"}
                  </span>
                </div>
              </div>

              <div className="p-5 space-y-4">
                {selectedRest.injection_detected && (
                  <div className="flex items-start gap-2 p-3 rounded-2xl bg-[#2C1A0E] border border-[#FF5722]/40 text-xs text-[#FFE0CC]">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-[#FF5722]" />
                    <span>Suspicious text removed from this restaurant&apos;s listing for safety.</span>
                  </div>
                )}

                {feedback && (
                  <div
                    className={`px-3.5 py-2.5 rounded-2xl text-xs font-semibold border ${
                      feedback.type === "ok"
                        ? "bg-[#112619] text-[#6CF0A1] border-[#22D36B]/40"
                        : "bg-[#2C1412] text-[#FFD6CC] border-[#FF5722]/40"
                    }`}
                  >
                    {feedback.text}
                  </div>
                )}

                {menuDishes.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-[#1E1B18] border border-white/10 text-center">
                    <p className="font-display text-lg text-[#FFD13B]">No safe dishes here</p>
                    <p className="text-xs text-[#C9BFA9] mt-1">
                      Nothing at this kitchen matches your {user.diet} profile and allergen rules.
                    </p>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                    {menuDishes.map((d) => (
                      <article
                        key={d.id}
                        className={`group rounded-2xl bg-[#1E1B18] border overflow-hidden flex flex-col justify-between transition hover:-translate-y-0.5 shadow-md ${
                          d.safe_for_user
                            ? "border-white/[0.08] hover:border-[#FFD13B]/50"
                            : "border-red-500/35"
                        }`}
                      >
                        <div className="relative h-32 overflow-hidden">
                          <img
                            src={getDishImage(d.name, selectedRest.cuisine)}
                            alt={d.name}
                            loading="lazy"
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                          <span
                            className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              d.veg_type === "veg"
                                ? "bg-[#22D36B] text-[#0D0C0B]"
                                : d.veg_type === "egg"
                                ? "bg-[#FFD13B] text-[#0D0C0B]"
                                : "bg-[#FF5722] text-white"
                            }`}
                          >
                            {d.jain_friendly ? "jain" : d.veg_type}
                          </span>
                          <span className="absolute bottom-2 right-2 px-2.5 py-0.5 rounded-full bg-[#FFD13B] text-[#0D0C0B] font-mono-num text-xs font-bold shadow">
                            {formatINR(d.price)}
                          </span>
                        </div>

                        <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                          <div>
                            <h4 className="text-sm font-bold leading-snug text-[#FFF7EA] line-clamp-2 min-h-[2.5rem]">
                              {d.name}
                            </h4>
                            <div className="flex items-center justify-between font-mono-num text-[11px] mt-1">
                              <span className="text-[#FFD13B] inline-flex items-center gap-1">
                                <Flame className="w-3 h-3 text-[#FF5722]" /> {d.spice_level}/5
                              </span>
                              <span className="text-[#22D36B]">{d.eta_minutes}m</span>
                            </div>
                            {!d.safe_for_user && (
                              <p className="text-[10px] font-semibold text-red-300 mt-1">
                                {d.blocked_reasons[0]}
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => void handleAdd(d.id, d.name)}
                            className={`w-full py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition ${
                              d.safe_for_user && selectedRest.is_open
                                ? "bg-[#FFD13B] hover:bg-[#22D36B] text-[#0D0C0B]"
                                : "bg-white/[0.06] text-[#C9BFA9]"
                            }`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                            {!selectedRest.is_open
                              ? "Closed"
                              : d.safe_for_user
                              ? "Add to bag"
                              : "Blocked"}
                          </button>
                        </div>
                      </article>
                    ))}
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
