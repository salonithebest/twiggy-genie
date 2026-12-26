"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Clock,
  Flame,
  Loader2,
  Plus,
  Search,
  Star,
  Store,
} from "lucide-react";
import { getCuisineImage, getDishImage } from "@/lib/food-images";
import type { AnnotatedDish, CartSummary, SafeRestaurant } from "@/lib/types";
import { formatINR } from "@/lib/utils";

interface ExploreDrawerProps {
  userCity: string;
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
  userCity,
  onCartUpdated,
  onBlocked,
}: ExploreDrawerProps) {
  const [restaurants, setRestaurants] = useState<(SafeRestaurant & { safe_dish_count: number })[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [cuisine, setCuisine] = useState("All");
  const [openOnly, setOpenOnly] = useState(false);
  const [allCities, setAllCities] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [menuDishes, setMenuDishes] = useState<AnnotatedDish[]>([]);
  const [selectedRest, setSelectedRest] = useState<SafeRestaurant | null>(null);
  const [menuLoading, setMenuLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (cuisine !== "All") params.set("cuisine", cuisine);
    if (openOnly) params.set("open_only", "true");
    if (allCities) params.set("all_cities", "true");
    params.set("limit", "40");

    fetch(`/api/restaurants?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setRestaurants(d.restaurants ?? []);
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [q, cuisine, openOnly, allCities]);

  async function openMenu(id: string) {
    setSelectedId(id);
    setMenuLoading(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/restaurants/${id}/menu`);
      const data = await res.json();
      if (res.ok) {
        setSelectedRest(data.restaurant);
        setMenuDishes(data.dishes ?? []);
      }
    } finally {
      setMenuLoading(false);
    }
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
    setFeedback({ type: "ok", text: `Added ${dishName} to your bag!` });
  }

  return (
    <div className="h-full flex flex-col gap-3 overflow-hidden">
      {/* Search bar */}
      <div className="bg-[#141714] border-2 border-[#262D26] rounded-[24px] p-3 space-y-2.5 shrink-0">
        <div className="flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[#8E9B91] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={`Search dishes or kitchens in ${allCities ? "all 6 cities" : userCity}...`}
              className="w-full pl-9 pr-3 py-2 rounded-xl border-2 border-[#2A312A] bg-[#0B0D0B] text-sm text-[#FFF7E6] placeholder:text-[#657268] focus:outline-none focus:border-[#FFC900]"
            />
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-2 rounded-xl bg-[#0B0D0B] border-2 border-[#2A312A] cursor-pointer text-[#FFF7E6]">
            <input
              type="checkbox"
              checked={openOnly}
              onChange={(e) => setOpenOnly(e.target.checked)}
              className="accent-[#FFC900]"
            />
            Open now
          </label>
          <label className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-2 rounded-xl bg-[#0B0D0B] border-2 border-[#2A312A] cursor-pointer text-[#FFF7E6]">
            <input
              type="checkbox"
              checked={allCities}
              onChange={(e) => setAllCities(e.target.checked)}
              className="accent-[#FFC900]"
            />
            All 6 cities
          </label>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CUISINES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCuisine(c)}
              className={`px-3 py-1 rounded-full text-xs font-black border-2 transition cursor-pointer ${
                cuisine === c
                  ? "bg-[#FFC900] text-[#0B0D0B] border-[#0B0D0B]"
                  : "bg-[#0B0D0B] text-[#B0BEB3] border-[#2A312A] hover:border-[#FFC900]"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Split view */}
      <div className="flex-1 min-h-0 grid lg:grid-cols-12 gap-4 overflow-hidden">
        <div className="lg:col-span-5 overflow-y-auto space-y-2.5 pr-1">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-sm text-[#FFC900] font-bold gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading kitchens...
            </div>
          ) : restaurants.length === 0 ? (
            <div className="text-center py-12 text-sm text-[#8E9B91] bg-[#141714] border-2 border-[#262D26] rounded-[24px]">
              No kitchens matched your filters.
            </div>
          ) : (
            restaurants.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => openMenu(r.id)}
                className={`group w-full text-left p-2.5 rounded-2xl border-2 transition flex items-center gap-3 cursor-pointer ${
                  selectedId === r.id
                    ? "bg-[#FFC900] border-[#0B0D0B] text-[#0B0D0B] chunky-btn"
                    : "bg-[#141714] border-[#262D26] hover:border-[#FFC900] text-[#FFF7E6]"
                }`}
              >
                <img
                  src={getCuisineImage(r.cuisine)}
                  alt={r.name}
                  className="w-16 h-16 rounded-xl object-cover shrink-0 transition-transform duration-300 group-hover:scale-105 border border-black/30"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-display font-extrabold text-sm truncate">{r.name}</span>
                    {!r.is_open && (
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-red-600 text-white">
                        CLOSED
                      </span>
                    )}
                  </div>
                  <p
                    className={`text-xs mt-0.5 truncate font-semibold ${
                      selectedId === r.id ? "text-[#0B0D0B]/75" : "text-[#95A498]"
                    }`}
                  >
                    {r.cuisine} · {r.safe_dish_count} safe dishes
                  </p>
                  <div className="flex items-center gap-2.5 mt-1 text-[11px] font-black">
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3 h-3 fill-[#FF5E1A] text-[#FF5E1A]" /> {r.rating}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {r.eta_minutes}m
                    </span>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-7 overflow-y-auto bg-[#141714] border-2 border-[#262D26] rounded-[24px] overflow-x-hidden chunky-card">
          {!selectedId ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-[#9AA89D] p-8 space-y-4">
              <div className="grid grid-cols-3 gap-2 max-w-sm">
                <img src="/images/north-indian.jpg" alt="" className="w-full h-24 object-cover rounded-2xl border-2 border-[#2A312A]" />
                <img src="/images/south-indian.jpg" alt="" className="w-full h-24 object-cover rounded-2xl border-2 border-[#2A312A]" />
                <img src="/images/chinese.jpg" alt="" className="w-full h-24 object-cover rounded-2xl border-2 border-[#2A312A]" />
              </div>
              <Store className="w-7 h-7 text-[#FFC900]" />
              <p className="font-display text-lg font-extrabold text-[#FFF7E6]">Pick a kitchen to browse</p>
              <p className="text-xs">Every dish is checked against your diet & allergies automatically.</p>
            </div>
          ) : menuLoading ? (
            <div className="flex items-center justify-center py-16 text-sm text-[#FFC900] font-bold gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading menu...
            </div>
          ) : (
            selectedRest && (
              <div>
                <div className="relative h-40 w-full overflow-hidden">
                  <img
                    src={getCuisineImage(selectedRest.cuisine)}
                    alt={selectedRest.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#141714] via-[#141714]/45 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2 text-[#FFF7E6]">
                    <div>
                      <h3 className="font-display text-2xl font-extrabold leading-tight">
                        {selectedRest.name}
                      </h3>
                      <p className="text-xs text-[#C6D1C8] line-clamp-1">
                        {selectedRest.safe_description}
                      </p>
                    </div>
                    <span
                      className={`text-[10px] font-black px-3 py-1 rounded-full shrink-0 border border-[#0B0D0B] ${
                        selectedRest.is_open
                          ? "bg-[#FFC900] text-[#0B0D0B]"
                          : "bg-red-600 text-white"
                      }`}
                    >
                      {selectedRest.is_open ? `OPEN · ${selectedRest.eta_minutes}m` : "CLOSED"}
                    </span>
                  </div>
                </div>

                <div className="p-4 space-y-3">
                  {selectedRest.injection_detected && (
                    <div className="flex items-start gap-2 text-[11px] text-[#FFD9B3] bg-[#2A1D12] border border-[#FF5E1A]/50 rounded-xl p-2.5 font-semibold">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#FF5E1A]" />
                      <span>We cleaned suspicious text from this listing for your safety.</span>
                    </div>
                  )}

                  {feedback && (
                    <div
                      className={`px-3 py-2 rounded-xl text-xs font-extrabold border-2 ${
                        feedback.type === "ok"
                          ? "bg-[#00C853]/15 text-[#00C853] border-[#00C853]/40"
                          : "bg-red-500/15 text-red-300 border-red-500/40"
                      }`}
                    >
                      {feedback.text}
                    </div>
                  )}

                  <div className="grid sm:grid-cols-2 gap-3">
                    {menuDishes.map((d) => (
                      <div
                        key={d.id}
                        className={`group rounded-2xl border-2 overflow-hidden flex flex-col justify-between transition ${
                          d.safe_for_user
                            ? "border-[#2A312A] bg-[#1B1F1B] hover:border-[#FFC900]"
                            : "border-red-500/35 bg-[#221515] opacity-85"
                        }`}
                      >
                        <div className="relative h-28 w-full overflow-hidden">
                          <img
                            src={getDishImage(d.name, selectedRest.cuisine)}
                            alt={d.name}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                          />
                          <span className="absolute top-2 right-2 px-2.5 py-0.5 rounded-full bg-[#FFC900] text-[#0B0D0B] text-xs font-black border border-[#0B0D0B]">
                            {formatINR(d.price)}
                          </span>
                          <span
                            className={`absolute top-2 left-2 text-[9px] font-black px-1.5 py-0.5 rounded uppercase ${
                              d.veg_type === "veg"
                                ? "bg-[#00C853] text-[#0B0D0B]"
                                : d.veg_type === "egg"
                                ? "bg-[#FFC900] text-[#0B0D0B]"
                                : "bg-red-600 text-white"
                            }`}
                          >
                            {d.veg_type}
                          </span>
                        </div>
                        <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="font-display font-extrabold text-sm text-[#FFF7E6] leading-snug">
                              {d.name}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              {d.jain_friendly && (
                                <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-[#00C853]/20 text-[#00C853]">
                                  Jain
                                </span>
                              )}
                              {d.spice_level >= 3 && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#FF5E1A]">
                                  <Flame className="w-3 h-3" /> {d.spice_level}/5
                                </span>
                              )}
                              <span className="text-[10px] text-[#95A498]">{d.eta_minutes}m</span>
                            </div>
                            {!d.safe_for_user && (
                              <p className="text-[10px] text-red-300 font-bold mt-1">
                                {d.blocked_reasons[0]}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAdd(d.id, d.name)}
                            className={`w-full py-2 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1 transition cursor-pointer ${
                              d.safe_for_user && selectedRest.is_open
                                ? "bg-[#FFC900] hover:bg-[#00C853] text-[#0B0D0B] border border-[#0B0D0B]"
                                : "bg-[#2A2222] hover:bg-red-600/30 text-[#C8B8B8]"
                            }`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                            {!selectedRest.is_open
                              ? "Currently Closed"
                              : d.safe_for_user
                              ? "Add to Bag"
                              : "Not Safe for Profile"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
