"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Clock, Flame, Loader2, UtensilsCrossed, Volume2, VolumeX } from "lucide-react";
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
    img: "/images/south-indian.jpg",
  },
  {
    label: "Jain · no peanut",
    city: "Mumbai",
    diet: "jain" as Diet,
    allergens: ["peanut"],
    budget: 500,
    name: "Diya (Demo)",
    img: "/images/healthy.jpg",
  },
  {
    label: "Non-veg · no shellfish",
    city: "Chennai",
    diet: "nonveg" as Diet,
    allergens: ["shellfish"],
    budget: 600,
    name: "Karthik (Demo)",
    img: "/images/chinese.jpg",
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

  const [authMode, setAuthMode] = useState<"start" | "login">("start");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const authFormRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".chapter-card").forEach((el) => {
        gsap.fromTo(
          el,
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 88%", once: true },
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

  const fastestEta = dishes.length > 0 ? Math.min(...dishes.map((d) => d.eta_minutes)) : null;

  return (
    <div ref={rootRef} className="min-h-screen cinema-grade text-[#FFF7EA] relative overflow-x-hidden">
      <div className="film-grain" aria-hidden="true" />
      {!introDone && <ColdOpen onComplete={() => setIntroDone(true)} />}

      {/* Frosted sleek header */}
      <header className="sticky top-0 z-40 h-16 px-4 sm:px-8 bg-[#0D0C0B]/80 backdrop-blur-xl border-b border-white/[0.08] flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#FFD13B] to-[#FF5722] flex items-center justify-center text-[#0D0C0B] shadow-lg shadow-[#FF5722]/25">
            <UtensilsCrossed className="w-4 h-4" />
          </div>
          <span className="font-display text-xl tracking-tight leading-none">
            Twiggy<span className="text-[#FFD13B]">.</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            aria-label={soundOn ? "Mute sound" : "Enable sound"}
            className="px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition"
          >
            {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{soundOn ? "Sound on" : "Sound off"}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              authFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
            }
            className="px-4 py-1.5 rounded-full bg-[#FFD13B] text-[#0D0C0B] font-bold text-xs shadow-lg shadow-[#FFD13B]/20 cursor-pointer hover:brightness-105 transition"
          >
            Start ordering
          </button>
        </div>
      </header>

      {/* Atmospheric Full-Bleed Hero */}
      <section className="relative min-h-[74vh] flex items-center overflow-hidden border-b border-white/[0.08]">
        <div className="absolute inset-0">
          <img
            src="/images/north-indian.jpg"
            alt="Warm steaming Indian curry and naan"
            className="w-full h-full object-cover animate-push-in opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0D0C0B] via-[#0D0C0B]/80 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D0C0B] via-transparent to-[#0D0C0B]/40" />
        </div>

        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-8 py-12 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-[#FF5722]/20 border border-[#FF5722]/40 text-xs font-bold text-[#FFB099]">
                120+ kitchens · 6 Indian cities
              </span>
              {fastestEta !== null && fastestEta < 30 && (
                <span className="px-3 py-1 rounded-full bg-[#22D36B]/20 border border-[#22D36B]/40 text-xs font-bold text-[#6CF0A1] inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Under 30 mins
                </span>
              )}
              {fastestEta !== null && fastestEta >= 30 && (
                <span className="px-3 py-1 rounded-full bg-white/[0.08] border border-white/15 font-mono-num text-xs font-semibold text-[#FFD13B]">
                  Fastest now: {fastestEta} mins
                </span>
              )}
            </div>

            <h1 className="font-display text-5xl sm:text-7xl leading-[1.02] tracking-tight text-[#FFF7EA]">
              <span className="block word-cut-1">Big.</span>
              <span className="block bg-gradient-to-r from-[#FFD13B] to-[#FF7B29] bg-clip-text text-transparent word-cut-2">
                Cheesy.
              </span>
              <span className="block word-cut-3">Delivered hot.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#D5CCB8] max-w-xl leading-relaxed">
              Browse real food in your city first. Order by chat, Hinglish, or voice — every allergen and diet rule enforced automatically.
            </p>

            {/* Sleek rounded city selector */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {CITIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCity(c)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                    city === c
                      ? "bg-[#FFD13B] text-[#0D0C0B] shadow-md"
                      : "bg-white/[0.07] text-[#E8DFCE] border border-white/10 hover:border-[#FFD13B]/50"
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

      {/* CH.01 — Menu Rail */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-12 space-y-6">
        <div className="chapter-card flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-[0.2em] text-[#FFD13B]">
              Now showing in {city}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl text-[#FFF7EA] mt-1">
              Tonight&apos;s menu
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-full bg-white/[0.05] border border-white/10">
            {(["veg", "jain", "eggetarian", "nonveg"] as Diet[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDietFilter(d)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold capitalize cursor-pointer transition ${
                  dietFilter === d
                    ? "bg-[#22D36B] text-[#0D0C0B] shadow"
                    : "text-[#C9BFA9] hover:text-[#FFF7EA]"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <p className="text-xs text-[#C9BFA9]">
          {loadingMenu
            ? `Loading ${city} kitchens...`
            : `${totalKitchens} open kitchens in ${city} matching ${dietFilter}.`}
        </p>

        {loadingMenu ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm text-[#FFD13B]">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading menu...
          </div>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory">
            {dishes.map((dish) => (
              <article
                key={dish.id}
                onClick={() =>
                  authFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
                }
                className="group snap-start shrink-0 w-[238px] rounded-3xl bg-[#171513] border border-white/[0.09] hover:border-[#FFD13B]/50 overflow-hidden flex flex-col cursor-pointer transition-all duration-300 hover:-translate-y-1.5 shadow-xl"
              >
                <div className="relative h-[200px] overflow-hidden bg-[#0D0C0B]">
                  <img
                    src={getDishImage(dish.name, dish.cuisine)}
                    alt={dish.name}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-black/80 text-[#FFF7EA] text-[10px] font-bold">
                    {dish.cuisine}
                  </span>
                  <span
                    className={`absolute top-3 right-3 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      dish.veg_type === "veg"
                        ? "bg-[#22D36B] text-[#0D0C0B]"
                        : dish.veg_type === "egg"
                        ? "bg-[#FFD13B] text-[#0D0C0B]"
                        : "bg-[#FF5722] text-white"
                    }`}
                  >
                    {dish.veg_type}
                  </span>
                  <span className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-[#FFD13B] text-[#0D0C0B] font-mono-num text-xs font-bold shadow">
                    {formatINR(dish.price)}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold leading-snug text-[#FFF7EA] line-clamp-2 min-h-[2.5rem]">
                      {dish.name}
                    </h3>
                    <p className="text-xs text-[#C9BFA9] mt-1">{dish.restaurant_name}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-white/[0.08] font-mono-num text-[11px]">
                    <span className="text-[#FFD13B] inline-flex items-center gap-1 font-bold">
                      <Flame className="w-3 h-3 text-[#FF5722]" /> {dish.spice_level}/5
                    </span>
                    <span className="text-[#22D36B] font-bold">{dish.eta_minutes}m</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* CH.02 — 3-field Quick Start */}
      <section ref={authFormRef} className="max-w-7xl mx-auto px-4 sm:px-8 pb-16 pt-4">
        <div className="chapter-card mb-6">
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF5722]">
            Quick start
          </div>
          <h2 className="font-display text-3xl sm:text-4xl text-[#FFF7EA] mt-1">
            3 fields. Then eat.
          </h2>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 rounded-3xl bg-[#171513] border border-white/10 shadow-2xl p-6 sm:p-8">
            <div className="inline-flex gap-1 p-1 rounded-full bg-white/[0.05] border border-white/10 mb-5">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("start");
                  setAuthError(null);
                }}
                className={`px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer transition ${
                  authMode === "start" ? "bg-[#FFD13B] text-[#0D0C0B]" : "text-[#C9BFA9]"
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
                className={`px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer transition ${
                  authMode === "login" ? "bg-[#FFD13B] text-[#0D0C0B]" : "text-[#C9BFA9]"
                }`}
              >
                Sign in
              </button>
            </div>

            {authError && (
              <div className="mb-4 px-3.5 py-2.5 rounded-2xl bg-[#2C1412] border border-[#FF5722]/40 text-[#FFD6CC] text-xs font-semibold">
                {authError}
              </div>
            )}

            <form onSubmit={handleQuickStart} className="space-y-4">
              {authMode === "start" && (
                <label className="block">
                  <span className="text-xs font-semibold text-[#C9BFA9]">City</span>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="mt-1 w-full px-4 py-2.5 rounded-2xl bg-[#0F0E0C] border border-white/10 focus:border-[#FFD13B]/60 text-sm text-[#FFF7EA]"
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
                <span className="text-xs font-semibold text-[#C9BFA9]">Email</span>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="priya@example.com"
                  className="mt-1 w-full px-4 py-2.5 rounded-2xl bg-[#0F0E0C] border border-white/10 focus:border-[#FFD13B]/60 text-sm text-[#FFF7EA] placeholder:text-[#7D7466]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-[#C9BFA9]">Password</span>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="mt-1 w-full px-4 py-2.5 rounded-2xl bg-[#0F0E0C] border border-white/10 focus:border-[#FFD13B]/60 text-sm text-[#FFF7EA] placeholder:text-[#7D7466]"
                />
              </label>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#FFD13B] to-[#FF7B29] text-[#0D0C0B] font-bold text-sm btn-hard flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                {authMode === "start" ? "Enter the kitchen →" : "Sign in"}
              </button>
              <p className="text-xs text-[#9D9380]">
                Allergens, address, and budget can be customized anytime in your profile after you browse.
              </p>
            </form>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-[#22D36B]">
              Or try a one-click tasting profile
            </div>
            {DEMO_TICKETS.map((t) => (
              <button
                key={t.label}
                type="button"
                disabled={authLoading}
                onClick={() => handleDemoTicket(t)}
                className="group w-full p-3.5 rounded-2xl bg-[#171513] hover:bg-[#FFD13B] text-[#FFF7EA] hover:text-[#0D0C0B] border border-white/10 hover:border-[#FFD13B] flex items-center gap-4 cursor-pointer transition shadow-lg"
              >
                <img
                  src={t.img}
                  alt={t.label}
                  className="w-14 h-14 rounded-2xl object-cover shrink-0 ring-1 ring-white/15"
                />
                <div className="text-left flex-1">
                  <div className="font-bold text-base leading-tight capitalize">{t.label}</div>
                  <div className="font-mono-num text-xs mt-0.5 text-[#FFD13B] group-hover:text-[#0D0C0B]/80 font-semibold">
                    {t.city} · Budget ₹{t.budget}
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
