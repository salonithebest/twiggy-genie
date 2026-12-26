"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Clock, Flame, Loader2, Volume2, VolumeX } from "lucide-react";
import { getDishImage } from "@/lib/food-images";
import { CITIES, type Diet, type PublicUser } from "@/lib/types";
import { formatINR } from "@/lib/utils";
import AnimatedBurger from "./AnimatedBurger";
import ColdOpen from "./ColdOpen";

interface PreviewDish {
  id: string;
  name: string;
  restaurant_id: string;
  restaurant_name: string;
  cuisine: string;
  city: string;
  price: number;
  rating: number;
  eta_minutes: number;
  spice_level: number;
  veg_type: "veg" | "egg" | "nonveg";
  jain_friendly: boolean;
}

interface LandingTrailerProps {
  onAuthenticated: (user: PublicUser) => void;
}

const DEMO_TICKETS = [
  {
    label: "Veg · no peanut",
    city: "Bengaluru",
    diet: "veg" as Diet,
    allergens: ["peanut"],
    budget: 400,
    name: "Aarav (Demo)",
  },
  {
    label: "Jain · no peanut",
    city: "Mumbai",
    diet: "jain" as Diet,
    allergens: ["peanut"],
    budget: 500,
    name: "Diya (Demo)",
  },
  {
    label: "Non-veg · no shellfish",
    city: "Chennai",
    diet: "nonveg" as Diet,
    allergens: ["shellfish"],
    budget: 600,
    name: "Karthik (Demo)",
  },
];

export default function LandingTrailer({ onAuthenticated }: LandingTrailerProps) {
  const [introDone, setIntroDone] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [city, setCity] = useState<string>("Bengaluru");
  const [dietFilter, setDietFilter] = useState<Diet>("veg");
  const [dishes, setDishes] = useState<PreviewDish[]>([]);
  const [totalKitchens, setTotalKitchens] = useState(0);
  const [loadingMenu, setLoadingMenu] = useState(true);

  // 3-field quick start (full diet/allergen/budget collected AFTER first browse)
  const [authMode, setAuthMode] = useState<"start" | "login">("start");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [hoveredDishId, setHoveredDishId] = useState<string | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const authFormRef = useRef<HTMLDivElement>(null);

  // Load real menu data immediately for the chosen city + diet
  useEffect(() => {
    let active = true;
    setLoadingMenu(true);
    fetch(`/api/catalog/preview?city=${encodeURIComponent(city)}&diet=${dietFilter}`)
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setDishes(d.dishes ?? []);
        setTotalKitchens(d.total_restaurants ?? 0);
      })
      .finally(() => active && setLoadingMenu(false));
    return () => {
      active = false;
    };
  }, [city, dietFilter]);

  // GSAP ScrollTrigger whip-pan chapter reveals
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".chapter-card").forEach((el) => {
        gsap.fromTo(
          el,
          { x: -32, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            duration: 0.45,
            ease: "power3.out",
            scrollTrigger: {
              trigger: el,
              start: "top 88%",
              once: true,
            },
          }
        );
      });
    }, rootRef);
    return () => ctx.revert();
  }, [introDone]);

  async function handleQuickStart(e: React.FormEvent) {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      const endpoint = authMode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        authMode === "login"
          ? { email, password }
          : {
              email,
              password,
              name: email.split("@")[0].replace(/[._-]/g, " ") || "Foodie",
              city,
              diet: dietFilter,
              allergens: [],
              default_budget: 500,
            };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Could not sign you in.");
        return;
      }
      onAuthenticated(data.user);
    } catch {
      setAuthError("Network error. Try again.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleDemoTicket(p: (typeof DEMO_TICKETS)[number]) {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const rand = Math.random().toString(36).slice(2, 7);
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: p.name,
          email: `demo-${p.diet}-${rand}@twiggy.local`,
          password: `TwiggyDemo#${rand}`,
          city: p.city,
          diet: p.diet,
          allergens: p.allergens,
          default_budget: p.budget,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Could not launch demo.");
        return;
      }
      onAuthenticated(data.user);
    } catch {
      setAuthError("Network error.");
    } finally {
      setAuthLoading(false);
    }
  }

  const fastestEta =
    dishes.length > 0 ? Math.min(...dishes.map((d) => d.eta_minutes)) : null;

  return (
    <div ref={rootRef} className="min-h-screen cinema-grade text-[#FFF4E0] relative overflow-x-hidden">
      <div className="film-grain" aria-hidden="true" />
      {!introDone && <ColdOpen onComplete={() => setIntroDone(true)} />}

      {/* Fixed sharp top nav bar */}
      <header className="sticky top-0 z-40 h-16 px-4 sm:px-8 bg-[#0A0A0A] border-b-2 border-[#2A3136] flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="inline-block w-8 h-8 bg-[#FF4D12] border-2 border-[#FFF4E0] flex items-center justify-center font-display text-lg text-[#0A0A0A] leading-none">
            T
          </span>
          <span className="font-display text-2xl tracking-wide leading-none">
            TWIGGY<span className="text-[#FF4D12]">.</span>
          </span>
          <span className="hidden sm:inline-block font-mono-num text-[10px] font-bold uppercase px-2 py-0.5 bg-[#FFD60A] text-[#0A0A0A]">
            now showing
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            aria-label={soundOn ? "Mute trailer sound" : "Unmute trailer sound"}
            className="px-2.5 py-1.5 bg-[#12171A] hover:bg-[#FFD60A] text-[#FFF4E0] hover:text-[#0A0A0A] border border-[#2A3136] font-mono-num text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{soundOn ? "Sound on" : "Sound off"}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              authFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
            }
            className="px-3.5 py-1.5 bg-[#FFD60A] text-[#0A0A0A] font-bold text-xs btn-hard cursor-pointer"
          >
            Start ordering
          </button>
        </div>
      </header>

      {/* SCENE 2: Full-bleed HERO */}
      <section className="relative min-h-[76vh] flex items-center border-b-2 border-[#2A3136] overflow-hidden">
        {/* Background looping media with slow push-in */}
        <div className="absolute inset-0">
          <img
            src="/images/north-indian.jpg"
            alt="Slow push-in steaming curry and naan"
            className="w-full h-full object-cover animate-push-in opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0A] via-[#072128]/80 to-[#0A0A0A]/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-transparent to-[#0A0A0A]/40" />
        </div>

        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-8 py-12 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-num text-xs font-bold uppercase px-2.5 py-1 bg-[#FF4D12] text-[#0A0A0A]">
                120+ kitchens · 6 cities
              </span>
              {fastestEta !== null && fastestEta < 30 && (
                <span className="font-mono-num text-xs font-bold uppercase px-2.5 py-1 bg-[#C8FF00] text-[#0A0A0A] inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Under 30 mins
                </span>
              )}
              {fastestEta !== null && fastestEta >= 30 && (
                <span className="font-mono-num text-xs font-bold uppercase px-2.5 py-1 bg-[#12171A] text-[#FFD60A] border border-[#FFD60A]">
                  Fastest now: {fastestEta} mins
                </span>
              )}
            </div>

            <h1 className="font-display text-6xl sm:text-8xl leading-[0.88] tracking-tight text-[#FFF4E0]">
              <span className="block word-cut-1">BIG.</span>
              <span className="block text-[#FFD60A] word-cut-2">CHEESY.</span>
              <span className="block word-cut-3">
                DELIVERED<span className="text-[#FF4D12]">.</span>
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#D1C4AC] max-w-xl font-medium leading-relaxed">
              Browse real kitchens first. Order by chat, Hinglish, or voice. Every unsafe allergen and wrong-diet dish stays off your screen.
            </p>

            {/* Quick inline city selector (shows food in user's city immediately!) */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="font-mono-num text-xs uppercase text-[#FFD60A] font-bold mr-1">
                City:
              </span>
              {CITIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCity(c)}
                  className={`px-3 py-1.5 text-xs font-bold border-2 transition cursor-pointer ${
                    city === c
                      ? "bg-[#FFD60A] text-[#0A0A0A] border-[#0A0A0A] shadow-hard"
                      : "bg-[#0A0A0A] text-[#FFF4E0] border-[#2A3136] hover:border-[#FFD60A]"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <AnimatedBurger size="lg" interactive showCaption />
          </div>
        </div>
      </section>

      {/* SCENE 3: CH.01 — NOW SHOWING POSTER RAIL (Real data visible BEFORE signup!) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-12 space-y-6">
        <div className="chapter-card flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#FFD60A] pb-4">
          <div>
            <div className="font-mono-num text-xs uppercase tracking-[0.25em] text-[#FF4D12] font-bold">
              CH.01 — NOW SHOWING IN {city.toUpperCase()}
            </div>
            <h2 className="font-display text-4xl sm:text-5xl text-[#FFF4E0] mt-1 leading-none">
              TONIGHT&apos;S MENU
            </h2>
          </div>

          {/* Square diet tabs (zero pills!) */}
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter menu by diet">
            {(["veg", "jain", "eggetarian", "nonveg"] as Diet[]).map((d) => (
              <button
                key={d}
                type="button"
                role="tab"
                aria-selected={dietFilter === d}
                onClick={() => setDietFilter(d)}
                className={`px-3 py-1.5 text-xs font-bold uppercase border-2 cursor-pointer transition ${
                  dietFilter === d
                    ? "bg-[#C8FF00] text-[#0A0A0A] border-[#0A0A0A] shadow-hard"
                    : "bg-[#12171A] text-[#FFF4E0] border-[#2A3136] hover:border-[#C8FF00]"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <p className="font-mono-num text-xs text-[#D1C4AC]">
          {loadingMenu
            ? `Loading ${city} kitchens...`
            : `${totalKitchens} open kitchens in ${city} matching ${dietFilter} filter.`}
        </p>

        {loadingMenu ? (
          <div className="py-16 flex items-center justify-center gap-2 font-mono-num text-sm text-[#FFD60A]">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading tonight&apos;s lineup...
          </div>
        ) : dishes.length === 0 ? (
          <div className="p-8 bg-[#12171A] border-2 border-[#FF4D12] shadow-hard-orange text-center animate-camera-shake">
            <p className="font-display text-2xl text-[#FFD60A]">
              scene not found. try a different craving.
            </p>
            <p className="text-xs text-[#D1C4AC] mt-2">
              Switch city or diet filter above to explore more kitchens.
            </p>
          </div>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory">
            {dishes.map((dish) => {
              const active = hoveredDishId === dish.id;
              return (
                <article
                  key={dish.id}
                  onMouseEnter={() => setHoveredDishId(dish.id)}
                  onMouseLeave={() => setHoveredDishId(null)}
                  onClick={() =>
                    authFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
                  }
                  className="snap-start shrink-0 w-[230px] bg-[#12171A] border-2 border-[#2A3136] hover:border-[#FFD60A] shadow-hard cut-corner overflow-hidden flex flex-col cursor-pointer transition-transform duration-200 hover:-translate-y-1"
                >
                  <div className="relative h-[220px] overflow-hidden bg-[#0A0A0A]">
                    <img
                      src={getDishImage(dish.name, dish.cuisine)}
                      alt={dish.name}
                      loading="lazy"
                      className={`w-full h-full object-cover ${
                        active ? "poster-loop-active" : ""
                      }`}
                    />
                    {/* Solid contrast strip for category label */}
                    <span className="absolute top-0 left-0 px-2.5 py-1 bg-[#0A0A0A] text-[#FFF4E0] border-r-2 border-b-2 border-[#FFD60A] font-mono-num text-[10px] font-bold uppercase">
                      {dish.cuisine}
                    </span>
                    <span
                      className={`absolute top-0 right-0 px-2 py-1 font-mono-num text-[10px] font-bold uppercase ${
                        dish.veg_type === "veg"
                          ? "bg-[#C8FF00] text-[#0A0A0A]"
                          : dish.veg_type === "egg"
                          ? "bg-[#FFD60A] text-[#0A0A0A]"
                          : "bg-[#FF4D12] text-[#0A0A0A]"
                      }`}
                    >
                      {dish.veg_type}
                    </span>

                    {/* Ticket-stub price notch */}
                    <div className="ticket-notch absolute bottom-2 right-2 px-3 py-1 bg-[#FFD60A] text-[#0A0A0A] font-mono-num text-xs font-bold">
                      {formatINR(dish.price)}
                    </div>
                  </div>

                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg leading-tight text-[#FFF4E0] line-clamp-2 min-h-[2.6rem]">
                        {dish.name}
                      </h3>
                      <p className="text-xs text-[#D1C4AC] mt-1 font-medium">
                        {dish.restaurant_name}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[#2A3136] font-mono-num text-[11px]">
                      <span className="text-[#FFD60A] inline-flex items-center gap-1 font-bold">
                        <Flame className="w-3 h-3 text-[#FF4D12]" /> {dish.spice_level}/5
                      </span>
                      <span className="text-[#C8FF00] font-bold">{dish.eta_minutes}m</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* SCENE 4: CH.02 — 3-FIELD QUICK START (zero 10-field wall!) */}
      <section ref={authFormRef} className="max-w-7xl mx-auto px-4 sm:px-8 pb-16 pt-4">
        <div className="chapter-card border-b-2 border-[#FF4D12] pb-3 mb-6">
          <div className="font-mono-num text-xs uppercase tracking-[0.25em] text-[#FFD60A] font-bold">
            CH.02 — GET YOUR TICKET
          </div>
          <h2 className="font-display text-4xl sm:text-5xl text-[#FFF4E0] mt-1 leading-none">
            3 FIELDS. THEN EAT.
          </h2>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* 3-field Quick Start Form */}
          <div className="lg:col-span-6 bg-[#12171A] border-2 border-[#FFD60A] shadow-hard-yellow p-6 sm:p-8">
            <div className="flex gap-2 mb-5">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("start");
                  setAuthError(null);
                }}
                className={`px-4 py-2 text-xs font-bold border-2 cursor-pointer ${
                  authMode === "start"
                    ? "bg-[#FFD60A] text-[#0A0A0A] border-[#0A0A0A]"
                    : "bg-[#0A0A0A] text-[#FFF4E0] border-[#2A3136]"
                }`}
              >
                Quick start
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("login");
                  setAuthError(null);
                }}
                className={`px-4 py-2 text-xs font-bold border-2 cursor-pointer ${
                  authMode === "login"
                    ? "bg-[#FFD60A] text-[#0A0A0A] border-[#0A0A0A]"
                    : "bg-[#0A0A0A] text-[#FFF4E0] border-[#2A3136]"
                }`}
              >
                Sign in
              </button>
            </div>

            {authError && (
              <div className="mb-4 px-3 py-2 bg-[#2B0C0C] border-2 border-[#FF2D2D] text-[#FFD6D6] text-xs font-bold animate-camera-shake">
                {authError}
              </div>
            )}

            <form onSubmit={handleQuickStart} className="space-y-4">
              {authMode === "start" && (
                <label className="block">
                  <span className="font-mono-num text-xs font-bold uppercase text-[#FFD60A]">
                    1. Your city
                  </span>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="mt-1 w-full px-3.5 py-2.5 bg-[#0A0A0A] border-2 border-[#2A3136] focus:border-[#FFD60A] text-sm text-[#FFF4E0]"
                  >
                    {CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="block">
                <span className="font-mono-num text-xs font-bold uppercase text-[#FFD60A]">
                  {authMode === "start" ? "2. Email" : "Email"}
                </span>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="priya@example.com"
                  className="mt-1 w-full px-3.5 py-2.5 bg-[#0A0A0A] border-2 border-[#2A3136] focus:border-[#FFD60A] text-sm text-[#FFF4E0] placeholder:text-[#6B767C]"
                />
              </label>

              <label className="block">
                <span className="font-mono-num text-xs font-bold uppercase text-[#FFD60A]">
                  {authMode === "start" ? "3. Password" : "Password"}
                </span>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="mt-1 w-full px-3.5 py-2.5 bg-[#0A0A0A] border-2 border-[#2A3136] focus:border-[#FFD60A] text-sm text-[#FFF4E0] placeholder:text-[#6B767C]"
                />
              </label>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3.5 bg-[#FF4D12] hover:bg-[#FFD60A] text-[#0A0A0A] font-display text-2xl tracking-wide btn-hard flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {authLoading && <Loader2 className="w-5 h-5 animate-spin" />}
                {authMode === "start" ? "Enter the kitchen" : "Sign in"}
              </button>
              <p className="text-xs text-[#D1C4AC]">
                Allergens, address, and budget can be customized anytime inside your profile after you browse.
              </p>
            </form>
          </div>

          {/* 1-click Demo Profiles */}
          <div className="lg:col-span-6 space-y-3">
            <div className="font-mono-num text-xs uppercase font-bold text-[#C8FF00]">
              Or jump right in with a pre-configured pass:
            </div>
            {DEMO_TICKETS.map((t) => (
              <button
                key={t.label}
                type="button"
                disabled={authLoading}
                onClick={() => handleDemoTicket(t)}
                className="w-full p-4 bg-[#12171A] hover:bg-[#FFD60A] text-[#FFF4E0] hover:text-[#0A0A0A] border-2 border-[#2A3136] hover:border-[#0A0A0A] shadow-hard flex items-center justify-between gap-4 cursor-pointer transition group"
              >
                <div className="text-left">
                  <div className="font-display text-2xl leading-none">{t.label}</div>
                  <div className="font-mono-num text-xs mt-1 text-[#FFD60A] group-hover:text-[#0A0A0A] font-bold">
                    {t.city} · Budget ₹{t.budget}
                  </div>
                </div>
                <ArrowRight className="w-6 h-6 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
