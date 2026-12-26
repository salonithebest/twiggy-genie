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
  const [hoveredDish, setHoveredDish] = useState<string | null>(null);

  // Strictly scoped to user.city + user.diet + user.default_budget on initial load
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
    const run = async () => {
      const res = await fetch(`/api/restaurants/${id}/menu`);
      const data = await res.json();
      if (res.ok) {
        setSelectedRest(data.restaurant);
        // Hide unsafe/non-veg dishes for Jain/veg profiles strictly!
        const all = (data.dishes ?? []) as AnnotatedDish[];
        setMenuDishes(
          user.diet === "jain" || user.diet === "veg"
            ? all.filter((d) => d.safe_for_user)
            : all
        );
      }
      setMenuLoading(false);
    };

    // Use View Transitions API if supported
    const doc = document as Document & { startViewTransition?: (cb: () => void) => void };
    if (doc.startViewTransition) {
      doc.startViewTransition(() => {
        void run();
      });
    } else {
      await run();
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
    setFeedback({ type: "ok", text: `Snapped ${dishName} into your bag.` });
  }

  return (
    <div className="h-full flex flex-col gap-3 overflow-hidden">
      {/* Chapter header + square tab filters (zero pills!) */}
      <div className="bg-[#12171A] border-2 border-[#2A3136] p-3.5 space-y-3 shrink-0 shadow-hard">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-mono-num text-[10px] font-bold uppercase text-[#FF4D12]">
              CH.02 — {user.city.toUpperCase()} ONLY
            </div>
            <h2 className="font-display text-2xl leading-none text-[#FFF4E0]">
              NOW SHOWING KITCHENS
            </h2>
          </div>

          <div className="flex items-center gap-2 flex-1 max-w-md min-w-[200px]">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#D1C4AC] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                aria-label="Search kitchens or dishes"
                placeholder={`Search ${user.city} kitchens or dishes...`}
                className="w-full pl-9 pr-3 py-2 bg-[#0A0A0A] border-2 border-[#2A3136] focus:border-[#FFD60A] text-sm text-[#FFF4E0] placeholder:text-[#7D888F]"
              />
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-2 bg-[#0A0A0A] border-2 border-[#2A3136] cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={openOnly}
                onChange={(e) => setOpenOnly(e.target.checked)}
                className="accent-[#FFD60A]"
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
              className={`px-2.5 py-1 text-xs font-bold border-2 transition cursor-pointer ${
                cuisine === c
                  ? "bg-[#FFD60A] text-[#0A0A0A] border-[#0A0A0A]"
                  : "bg-[#0A0A0A] text-[#FFF4E0] border-[#2A3136] hover:border-[#FFD60A]"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Split Kitchen Rail + Tall Poster Menu Grid */}
      <div className="flex-1 min-h-0 grid lg:grid-cols-12 gap-4 overflow-hidden">
        <div className="lg:col-span-4 overflow-y-auto space-y-2 pr-1">
          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 font-mono-num text-xs text-[#FFD60A]">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading {user.city}...
            </div>
          ) : restaurants.length === 0 ? (
            <div className="p-6 bg-[#12171A] border-2 border-[#FF4D12] text-center animate-camera-shake">
              <p className="font-display text-lg text-[#FFD60A]">
                scene not found. try a different craving.
              </p>
            </div>
          ) : (
            restaurants.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => void openMenu(r.id)}
                className={`w-full text-left p-2.5 border-2 flex items-center gap-3 cursor-pointer transition ${
                  selectedId === r.id
                    ? "bg-[#FFD60A] text-[#0A0A0A] border-[#0A0A0A] shadow-hard"
                    : "bg-[#12171A] text-[#FFF4E0] border-[#2A3136] hover:border-[#FFD60A]"
                }`}
              >
                <img
                  src={getCuisineImage(r.cuisine)}
                  alt={r.name}
                  loading="lazy"
                  className="w-14 h-14 object-cover shrink-0 border border-[#0A0A0A]"
                />
                <div className="flex-1 min-w-0">
                  <div className="font-display text-base leading-tight line-clamp-2">
                    {r.name}
                  </div>
                  <div
                    className={`font-mono-num text-[10px] font-bold mt-0.5 flex items-center gap-2 ${
                      selectedId === r.id ? "text-[#0A0A0A]" : "text-[#D1C4AC]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-0.5">
                      <Star className="w-3 h-3" /> {r.rating}
                    </span>
                    <span className="inline-flex items-center gap-0.5">
                      <Clock className="w-3 h-3" /> {r.eta_minutes}m
                    </span>
                    {!r.is_open && (
                      <span className="px-1 bg-[#FF2D2D] text-[#0A0A0A]">CLOSED</span>
                    )}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-8 overflow-y-auto bg-[#12171A] border-2 border-[#2A3136] shadow-hard">
          {menuLoading || !selectedRest ? (
            <div className="h-full flex items-center justify-center py-16 font-mono-num text-xs text-[#FFD60A] gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading menu...
            </div>
          ) : (
            <div>
              {/* Kitchen Poster Header */}
              <div className="relative h-36 overflow-hidden border-b-2 border-[#FFD60A]">
                <img
                  src={getCuisineImage(selectedRest.cuisine)}
                  alt={selectedRest.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#072128]/55 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                  <div>
                    <span className="font-mono-num text-[10px] font-bold uppercase px-2 py-0.5 bg-[#0A0A0A] text-[#FFD60A] border border-[#FFD60A]">
                      {selectedRest.cuisine} · {selectedRest.city}
                    </span>
                    <h3 className="font-display text-3xl leading-none text-[#FFF4E0] mt-1">
                      {selectedRest.name}
                    </h3>
                  </div>
                  <span
                    className={`font-mono-num text-xs font-bold uppercase px-2.5 py-1 border-2 border-[#0A0A0A] ${
                      selectedRest.is_open
                        ? "bg-[#C8FF00] text-[#0A0A0A]"
                        : "bg-[#FF2D2D] text-[#0A0A0A]"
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

              <div className="p-4 space-y-3">
                {selectedRest.injection_detected && (
                  <div className="flex items-start gap-2 p-2.5 bg-[#2B1D0A] border-2 border-[#FF4D12] text-xs text-[#FFF4E0] font-semibold">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-[#FF4D12]" />
                    <span>Suspicious text removed from this restaurant&apos;s listing.</span>
                  </div>
                )}

                {feedback && (
                  <div
                    className={`px-3 py-2 text-xs font-bold border-2 ${
                      feedback.type === "ok"
                        ? "bg-[#112408] text-[#C8FF00] border-[#C8FF00]"
                        : "bg-[#2B0C0C] text-[#FFD6D6] border-[#FF2D2D] animate-camera-shake"
                    }`}
                  >
                    {feedback.text}
                  </div>
                )}

                {menuDishes.length === 0 ? (
                  <div className="p-8 bg-[#0A0A0A] border-2 border-[#FF4D12] text-center animate-camera-shake">
                    <p className="font-display text-xl text-[#FFD60A]">
                      scene not found. try a different craving.
                    </p>
                    <p className="text-xs text-[#D1C4AC] mt-1">
                      No dishes at this kitchen match your {user.diet} profile and allergen rules.
                    </p>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
                    {menuDishes.map((d) => (
                      <article
                        key={d.id}
                        onMouseEnter={() => setHoveredDish(d.id)}
                        onMouseLeave={() => setHoveredDish(null)}
                        className={`bg-[#0A0A0A] border-2 cut-corner overflow-hidden flex flex-col justify-between shadow-hard transition ${
                          d.safe_for_user
                            ? "border-[#2A3136] hover:border-[#FFD60A]"
                            : "border-[#FF2D2D]"
                        }`}
                      >
                        <div className="relative h-32 overflow-hidden">
                          <img
                            src={getDishImage(d.name, selectedRest.cuisine)}
                            alt={d.name}
                            loading="lazy"
                            className={`w-full h-full object-cover ${
                              hoveredDish === d.id ? "poster-loop-active" : ""
                            }`}
                          />
                          {/* Solid background strip for WCAG AA contrast */}
                          <span
                            className={`absolute top-0 left-0 px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase ${
                              d.veg_type === "veg"
                                ? "bg-[#C8FF00] text-[#0A0A0A]"
                                : d.veg_type === "egg"
                                ? "bg-[#FFD60A] text-[#0A0A0A]"
                                : "bg-[#FF4D12] text-[#0A0A0A]"
                            }`}
                          >
                            {d.jain_friendly ? "jain" : d.veg_type}
                          </span>
                          {/* Ticket-stub notched price */}
                          <span className="ticket-notch absolute bottom-1.5 right-1.5 px-2.5 py-0.5 bg-[#FFD60A] text-[#0A0A0A] font-mono-num text-xs font-bold">
                            {formatINR(d.price)}
                          </span>
                        </div>

                        <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                          <div>
                            {/* Full dish name — wraps to 2 lines, NEVER truncated */}
                            <h4 className="font-display text-lg leading-tight text-[#FFF4E0] line-clamp-2 min-h-[2.5rem]">
                              {d.name}
                            </h4>
                            <div className="flex items-center justify-between font-mono-num text-[11px] mt-1">
                              <span className="text-[#FFD60A] inline-flex items-center gap-1">
                                <Flame className="w-3 h-3 text-[#FF4D12]" /> {d.spice_level}/5
                              </span>
                              <span className="text-[#C8FF00]">{d.eta_minutes}m</span>
                            </div>
                            {!d.safe_for_user && (
                              <p className="text-[10px] font-bold text-[#FF7A7A] mt-1">
                                {d.blocked_reasons[0]}
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => void handleAdd(d.id, d.name)}
                            className={`w-full py-2 text-xs font-bold inline-flex items-center justify-center gap-1 btn-hard cursor-pointer ${
                              d.safe_for_user && selectedRest.is_open
                                ? "bg-[#FFD60A] hover:bg-[#C8FF00] text-[#0A0A0A]"
                                : "bg-[#2B0C0C] text-[#FFD6D6] border-[#FF2D2D]"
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
