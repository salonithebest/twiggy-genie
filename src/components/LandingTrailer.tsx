"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Flame, Loader2, MapPin, Sparkles } from "lucide-react";
import { getDishImage } from "@/lib/food-images";
import { CITIES, type Diet, type PublicUser } from "@/lib/types";
import { formatINR } from "@/lib/utils";
import AnimatedBurger from "./AnimatedBurger";
import ColdOpen from "./ColdOpen";
import CursorAroma from "./CursorAroma";
import LocationPickerModal from "./LocationPickerModal";
import { PepBasil, PepChilliGreen, PepChilliRed, PepGarlic, PepLemon } from "./PepIngredients";
import WaveDivider from "./WaveDivider";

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

const MOOD_PALETTES = [
  {
    id: "fresh",
    name: "Fresh & Jain",
    tagline: "Crisp · Light · Clean",
    handNote: "Lime on the side. Zero compromises.",
    bg: "#5AC52F",
    badge: "#11110F",
    heat: 2,
    img: "/images/healthy.jpg",
    sideImg: "/images/south-indian.jpg",
    diet: "jain" as Diet,
  },
  {
    id: "creamy",
    name: "Creamy & Rich",
    tagline: "Silky · Loud · Comfort",
    handNote: "Extra butter naan. Always.",
    bg: "#FF6500",
    badge: "#FFC521",
    heat: 3,
    img: "/images/north-indian.jpg",
    sideImg: "/images/desserts.jpg",
    diet: "veg" as Diet,
  },
  {
    id: "fire",
    name: "Fire & Spicy",
    tagline: "Bold · Smoky · Fierce",
    handNote: "Open a window. It gets smoky.",
    bg: "#FE1701",
    badge: "#FFC521",
    heat: 5,
    img: "/images/chinese.jpg",
    sideImg: "/images/street-food.jpg",
    diet: "nonveg" as Diet,
  },
];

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
  const [city, setCity] = useState<string>("Bengaluru");
  const [cityLabel, setCityLabel] = useState<string>("Bengaluru");
  const [customAddress, setCustomAddress] = useState<string>("Bengaluru, India");
  const [locationOpen, setLocationOpen] = useState(false);
  const [dietFilter, setDietFilter] = useState<Diet>("veg");
  const [dishes, setDishes] = useState<PreviewDish[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [activeMoodIdx, setActiveMoodIdx] = useState(1);
  const [activeClubIdx, setActiveClubIdx] = useState(0);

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
        setActiveClubIdx(0);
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
      gsap.utils.toArray<HTMLElement>(".reveal-band").forEach((el, idx) => {
        gsap.fromTo(
          el,
          {
            y: -64,
            opacity: 0,
            scale: 0.94,
            rotation: idx % 2 === 0 ? -1.8 : 1.8,
          },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            rotation: 0,
            duration: 0.85,
            ease: "bounce.out",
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

  const mood = MOOD_PALETTES[activeMoodIdx];
  const clubDishes = dishes.slice(0, 9);
  const selectedClubDish = clubDishes[activeClubIdx] ?? clubDishes[0];
  const scrollToStart = () =>
    authFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });

  return (
    <div ref={rootRef} className="min-h-screen bg-[#FFFAF0] text-[#11110F] overflow-x-hidden">
      <CursorAroma enabled showPizzaPointer />
      {!introDone && <ColdOpen onComplete={() => setIntroDone(true)} />}

      {/* FLOATING PEP PALS PILL NAVBAR */}
      <div className="sticky top-3 z-40 px-3 sm:px-6 max-w-6xl mx-auto">
        <header className="h-14 sm:h-16 px-4 sm:px-6 rounded-full bg-[#FFFAF0] comic-heavy comic-shadow flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-display text-xl sm:text-2xl tracking-tight text-[#11110F]">
              TWIGGY<span className="text-[#FF6500]">™</span>
            </span>
            <span className="hidden md:inline-block px-2.5 py-0.5 rounded-full bg-[#FFC521] comic-border text-[10px] font-black uppercase">
              {city}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLocationOpen(true)}
              aria-label="Choose location on map"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFC521]/45 hover:bg-[#FFC521] comic-border text-xs font-extrabold cursor-pointer transition max-w-[180px]"
            >
              <MapPin className="w-3.5 h-3.5 text-[#E23744] shrink-0" />
              <span className="truncate">{cityLabel}</span>
            </button>
            <button
              type="button"
              onClick={scrollToStart}
              className="px-4 sm:px-5 py-2 rounded-full bg-[#11110F] hover:bg-[#FF6500] text-[#FFFAF0] text-xs font-black uppercase tracking-wide cursor-pointer transition"
            >
              Start ordering →
            </button>
          </div>
        </header>
      </div>

      {/* === BAND 1: SUN-ORANGE HERO (#FF6500) === */}
      <section className="relative bg-[#FF6500] -mt-20 pt-28 pb-12 px-4 sm:px-6 overflow-hidden">
        {/* Pep Pals signature floating animated chillies, basil, lemon & garlic */}
        <div className="pointer-events-none hidden md:block absolute top-24 left-6 z-10 animate-chilli-jump" style={{ "--rest-rot": "-22deg" } as React.CSSProperties}>
          <PepChilliRed className="w-24 h-24" style={{ "--rest-rot": "-22deg" } as React.CSSProperties} />
        </div>
        <div className="pointer-events-none hidden md:block absolute top-32 right-8 z-10 animate-chilli-jump-alt" style={{ "--rest-rot": "18deg" } as React.CSSProperties}>
          <PepChilliGreen className="w-20 h-20" style={{ "--rest-rot": "18deg" } as React.CSSProperties} />
        </div>
        <div className="pointer-events-none hidden lg:block absolute bottom-28 left-10 z-10 animate-pic-bounce" style={{ "--base-rot": "-12deg" } as React.CSSProperties}>
          <PepBasil className="w-14 h-14" />
        </div>
        <div className="pointer-events-none hidden lg:block absolute bottom-32 right-12 z-10 animate-spin-slow">
          <PepLemon className="w-14 h-14" />
        </div>
        <div className="pointer-events-none hidden xl:block absolute top-64 left-24 z-10 animate-pic-bounce-alt" style={{ "--base-rot": "12deg" } as React.CSSProperties}>
          <PepGarlic className="w-12 h-12" />
        </div>

        <div className="max-w-6xl mx-auto space-y-8 relative z-20">
          {/* Massive Comic Display Headline */}
          <div className="text-center space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FFC521] comic-border comic-shadow-sm text-xs font-black uppercase">
              <Sparkles className="w-3.5 h-3.5" /> 120+ kitchens · 3,000+ dishes · 6 cities
            </span>
            <h1 className="font-display text-5xl sm:text-7xl lg:text-8xl uppercase leading-[0.94] text-[#11110F] tracking-tight">
              DINNER GOT
              <br />
              COMPANY<span className="text-[#FFFAF0]">.</span>
            </h1>
          </div>

          {/* 3-Panel Comic Strip (Pep Pals Signature!) */}
          <div className="grid md:grid-cols-3 gap-4 sm:gap-5 items-stretch pt-4">
            {/* Panel 1 */}
            <div className="relative bg-[#FFFAF0] comic-heavy comic-shadow p-4 rounded-2xl flex flex-col justify-between min-h-[250px]">
              <span className="font-display text-sm uppercase bg-[#11110F] text-[#FFFAF0] px-2.5 py-1 w-fit rounded-md">
                01. Same old dinner?
              </span>
              <div className="my-3 overflow-hidden rounded-xl comic-border h-36 animate-pic-bounce" style={{ "--base-rot": "-2deg" } as React.CSSProperties}>
                <img
                  src="/images/south-indian.jpg"
                  alt="Crispy Mysore Masala Dosa"
                  className="w-full h-full object-cover sticker"
                />
              </div>
              <p className="font-hand text-2xl font-bold text-[#11110F] leading-none">
                Scrolling 40 apps? Nah.
              </p>
            </div>

            {/* Panel 2 — Burger BREAKS OUT above the comic frame! */}
            <div className="relative bg-[#FFC521] comic-heavy comic-shadow p-4 rounded-2xl flex flex-col justify-between min-h-[250px] overflow-visible">
              <span className="font-display text-sm uppercase bg-[#11110F] text-[#FFC521] px-2.5 py-1 w-fit rounded-md">
                02. Enter Twiggy.
              </span>
              <div className="-mt-10 sm:-mt-14 mb-1 flex justify-center animate-bottle-drop">
                <AnimatedBurger size="md" interactive showCaption={false} />
              </div>
              <p className="font-hand text-2xl font-bold text-[#11110F] text-center leading-none">
                Say it. Tap it. Eat hot.
              </p>
            </div>

            {/* Panel 3 */}
            <div className="relative bg-[#FFFAF0] comic-heavy comic-shadow p-4 rounded-2xl flex flex-col justify-between min-h-[250px]">
              <span className="font-display text-sm uppercase bg-[#FE1701] text-[#FFFAF0] px-2.5 py-1 w-fit rounded-md">
                03. That&apos;s more like it.
              </span>
              <div className="my-3 overflow-hidden rounded-xl comic-border h-36 animate-pic-bounce-alt" style={{ "--base-rot": "2deg" } as React.CSSProperties}>
                <img
                  src="/images/north-indian.jpg"
                  alt="Butter Paneer and Naan"
                  className="w-full h-full object-cover sticker"
                />
              </div>
              <p className="font-hand text-2xl font-bold text-[#11110F] leading-none">
                Allergen-safe every bite.
              </p>
            </div>
          </div>

          {/* Floating White Rounded Bar with 3 Bouncing Tilted Dish Stickers */}
          <div className="reveal-band bg-[#FFFAF0] comic-heavy comic-shadow-lg rounded-3xl p-4 sm:p-5 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center -space-x-3 shrink-0">
              {[
                { src: "/images/street-food.jpg", rot: "-6deg", cls: "animate-pic-bounce" },
                { src: "/images/chinese.jpg", rot: "4deg", cls: "animate-pic-bounce-alt -translate-y-2" },
                { src: "/images/desserts.jpg", rot: "-3deg", cls: "animate-pic-bounce" },
              ].map((s, i) => (
                <img
                  key={i}
                  src={s.src}
                  alt=""
                  style={{ "--base-rot": s.rot } as React.CSSProperties}
                  className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover comic-border sticker bg-white ${s.cls}`}
                />
              ))}
            </div>

            <div className="text-center md:text-left flex-1 px-2">
              <p className="font-display text-lg sm:text-2xl uppercase leading-tight text-[#11110F]">
                Six cities. <span className="underline decoration-[#FF6500] decoration-4 underline-offset-4">Plenty to talk about.</span>
              </p>
              <p className="text-xs sm:text-sm text-[#5A5344] font-semibold mt-1">
                Strict Jain, Veg &amp; allergen guardrails baked right into every order.
              </p>
            </div>

            <button
              type="button"
              onClick={scrollToStart}
              className="w-full md:w-auto px-6 py-3.5 rounded-xl bg-[#11110F] hover:bg-[#E23744] text-[#FFFAF0] font-display text-sm uppercase tracking-wide pal-btn cursor-pointer shrink-0 inline-flex items-center justify-center gap-2"
            >
              Invite the crew <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      <WaveDivider topColor="#FF6500" bottomColor={mood.bg} />

      {/* === BAND 2: INTERACTIVE CROSSFADE MOOD SHOWCASE (Pep Pals "Shop the Sauces"!) === */}
      <section
        className="reveal-band relative py-14 sm:py-20 px-4 sm:px-6 transition-colors duration-700 overflow-hidden"
        style={{ backgroundColor: mood.bg }}
      >
        {/* Bouncing floating chillies framing the mood band */}
        <div className="pointer-events-none hidden md:block absolute top-10 right-10 animate-chilli-jump" style={{ "--rest-rot": "18deg" } as React.CSSProperties}>
          <PepChilliRed className="w-20 h-20" style={{ "--rest-rot": "18deg" } as React.CSSProperties} />
        </div>
        <div className="pointer-events-none hidden md:block absolute bottom-16 left-8 animate-chilli-jump-alt" style={{ "--rest-rot": "-24deg" } as React.CSSProperties}>
          <PepChilliGreen className="w-16 h-16" style={{ "--rest-rot": "-24deg" } as React.CSSProperties} />
        </div>
        <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-10 items-center">
          {/* Left copy + heat meter */}
          <div className="lg:col-span-5 space-y-4 text-[#11110F]">
            <span className="inline-block px-3 py-1 rounded-full bg-[#FFFAF0] comic-border text-xs font-black uppercase">
              {mood.tagline}
            </span>
            <h2 className="font-display text-5xl sm:text-6xl uppercase leading-[0.95] text-[#FFFAF0] drop-shadow-[4px_4px_0_#11110F]">
              {mood.name}
            </h2>
            <p className="font-hand text-3xl font-bold text-[#11110F]">
              &ldquo;{mood.handNote}&rdquo;
            </p>

            {/* 5-Flame Heat Meter */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#FFFAF0] comic-border comic-shadow-sm">
              <span className="text-xs font-black uppercase">Heat:</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <Flame
                    key={lvl}
                    className={`w-5 h-5 ${
                      lvl <= mood.heat
                        ? "fill-[#FF6500] text-[#11110F]"
                        : "text-[#D4CBB8]"
                    }`}
                  />
                ))}
              </div>
              <span className="font-mono-num text-xs font-bold">{mood.heat}/5</span>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setDietFilter(mood.diet);
                  scrollToStart();
                }}
                className="px-6 py-3.5 rounded-xl bg-[#11110F] text-[#FFFAF0] hover:bg-[#FFC521] hover:text-[#11110F] font-display text-sm uppercase pal-btn cursor-pointer inline-flex items-center gap-2"
              >
                Taste {mood.name} <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Center/Right: Speckled white circle + flying/swaying photo stickers! */}
          <div
            key={mood.id}
            className="lg:col-span-7 relative flex items-center justify-center min-h-[340px]"
          >
            {/* Speckled white backdrop circle */}
            <div className="w-72 h-72 sm:w-88 sm:h-88 rounded-full bg-[#FFFAF0] comic-heavy comic-shadow-lg flex items-center justify-center animate-ink-shoot">
              <div className="relative w-56 h-56 sm:w-68 sm:h-68 rounded-full overflow-hidden comic-heavy animate-pic-bounce" style={{ "--base-rot": "-2deg" } as React.CSSProperties}>
                <img
                  src={mood.img}
                  alt={mood.name}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Secondary floating bouncing sticker photo */}
            <div
              className="absolute -bottom-2 right-2 sm:right-12 w-28 h-28 sm:w-36 sm:h-36 rounded-2xl overflow-hidden bg-white p-1.5 comic-heavy comic-shadow animate-pic-bounce-alt"
              style={{ "--base-rot": "6deg" } as React.CSSProperties}
            >
              <img
                src={mood.sideImg}
                alt="Companion dish"
                className="w-full h-full object-cover rounded-xl"
              />
            </div>

            {/* Sparkle badge */}
            <div className="absolute top-2 left-4 sm:left-14 px-3.5 py-2 rounded-full bg-[#FFC521] comic-border comic-shadow-sm font-display text-xs uppercase -rotate-6 animate-sway-alt">
              Fresh drop!
            </div>
          </div>
        </div>

        {/* Bottom Floating Pill Mood Switcher Dock (Pep Pals Signature!) */}
        <div className="mt-10 flex justify-center">
          <div className="inline-flex flex-wrap justify-center gap-2 p-2 rounded-full bg-[#FFFAF0] comic-heavy comic-shadow">
            {MOOD_PALETTES.map((m, idx) => {
              const active = idx === activeMoodIdx;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveMoodIdx(idx)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-black uppercase cursor-pointer transition-all ${
                    active
                      ? "text-[#11110F] comic-border shadow-sm scale-105"
                      : "text-[#5A5344] hover:text-[#11110F]"
                  }`}
                  style={active ? { backgroundColor: m.bg } : undefined}
                >
                  <img
                    src={m.img}
                    alt={m.name}
                    className="w-6 h-6 rounded-full object-cover border border-[#11110F]"
                  />
                  <span>{m.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <WaveDivider topColor={mood.bg} bottomColor="#FFFAF0" flip />

      {/* === BAND 3: THE GOOD FOOD CLUB (Tilted Polaroid Card + Interactive Dish List!) === */}
      <section className="reveal-band bg-[#FFFAF0] py-16 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="font-hand text-2xl font-bold text-[#FF6500]">
                {city}&apos;s hottest plates
              </span>
              <h2 className="font-display text-4xl sm:text-5xl uppercase text-[#11110F] leading-none mt-1">
                THE CRAVING CLUB.
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {(["veg", "jain", "eggetarian", "nonveg"] as Diet[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDietFilter(d)}
                  className={`px-4 py-1.5 rounded-full text-xs font-black uppercase comic-border cursor-pointer transition ${
                    dietFilter === d
                      ? "bg-[#11110F] text-[#FFC521] comic-shadow-sm"
                      : "bg-[#FFFAF0] text-[#11110F] hover:bg-[#FFC521]"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {loadingMenu || !selectedClubDish ? (
            <div className="py-12 flex items-center justify-center gap-2 text-sm font-bold">
              <Loader2 className="w-4 h-4 animate-spin text-[#FF6500]" /> Plating {city}&apos;s dishes...
            </div>
          ) : (
            <div className="grid lg:grid-cols-12 gap-8 items-center">
              {/* Left: Tilted Polaroid Photo Card */}
              <div className="lg:col-span-5 flex justify-center">
                <div
                  key={selectedClubDish.id}
                  className="relative w-full max-w-sm bg-white p-3.5 rounded-3xl comic-heavy comic-shadow-lg animate-pic-bounce"
                  style={{ "--base-rot": "-2.5deg" } as React.CSSProperties}
                >
                  {/* Top-right circular time badge */}
                  <div className="absolute -top-4 -right-4 z-10 w-16 h-16 rounded-full bg-[#11110F] text-[#FFC521] comic-border flex flex-col items-center justify-center leading-none rotate-12 shadow-lg">
                    <span className="font-display text-lg">{selectedClubDish.eta_minutes}</span>
                    <span className="text-[9px] font-black uppercase">MIN</span>
                  </div>

                  <div className="relative h-64 rounded-2xl overflow-hidden comic-border">
                    <img
                      src={getDishImage(selectedClubDish.name, selectedClubDish.cuisine)}
                      alt={selectedClubDish.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-[#5AC52F] text-[#11110F] comic-border text-[10px] font-black uppercase">
                      {selectedClubDish.cuisine}
                    </span>
                    <span className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-[#FFC521] text-[#11110F] comic-border font-mono-num text-xs font-black">
                      {formatINR(selectedClubDish.price)}
                    </span>
                  </div>

                  <div className="pt-4 pb-1 px-1 flex items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-xl uppercase leading-tight text-[#11110F] line-clamp-2">
                        {selectedClubDish.name}
                      </h3>
                      <p className="text-xs font-bold text-[#5A5344] mt-0.5">
                        {selectedClubDish.restaurant_name}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={scrollToStart}
                      className="px-4 py-2 rounded-full bg-[#11110F] hover:bg-[#FF6500] text-[#FFFAF0] text-xs font-black uppercase shrink-0 cursor-pointer transition"
                    >
                      Order →
                    </button>
                  </div>
                </div>
              </div>

              {/* Right: Interactive 9-row dish list (Pep Pals style!) */}
              <div className="lg:col-span-7 divide-y-2 divide-[#11110F]/15 border-y-2 border-[#11110F]">
                {clubDishes.map((dish, idx) => {
                  const active = idx === activeClubIdx;
                  return (
                    <button
                      key={dish.id}
                      type="button"
                      onMouseEnter={() => setActiveClubIdx(idx)}
                      onClick={() => {
                        setActiveClubIdx(idx);
                        scrollToStart();
                      }}
                      className={`w-full py-3.5 px-3 flex items-center justify-between gap-3 text-left transition cursor-pointer ${
                        active ? "bg-[#FFC521]/35" : "hover:bg-[#F3EAD6]/70"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={
                            dish.veg_type === "veg"
                              ? "fssai-veg"
                              : dish.veg_type === "egg"
                              ? "fssai-egg"
                              : "fssai-nonveg"
                          }
                        />
                        <span
                          className={`font-display text-base sm:text-xl uppercase leading-tight line-clamp-2 ${
                            active
                              ? "text-[#11110F] underline decoration-[#FF6500] decoration-4 underline-offset-4"
                              : "text-[#3F3C32]"
                          }`}
                        >
                          {dish.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 font-mono-num text-xs font-bold">
                        <span className="hidden sm:inline text-[#5A5344]">
                          {dish.eta_minutes}m
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#11110F] text-[#FFC521]">
                          {formatINR(dish.price)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      <WaveDivider topColor="#FFFAF0" bottomColor="#FFC521" />

      {/* === BAND 4: 3-FIELD QUICK START (#FFC521) === */}
      <section ref={authFormRef} className="reveal-band relative bg-[#FFC521] py-16 px-4 sm:px-6 overflow-hidden">
        <div className="pointer-events-none hidden md:block absolute top-8 right-10 animate-chilli-jump" style={{ "--rest-rot": "14deg" } as React.CSSProperties}>
          <PepChilliRed className="w-16 h-16" style={{ "--rest-rot": "14deg" } as React.CSSProperties} />
        </div>
        <div className="pointer-events-none hidden md:block absolute bottom-10 left-8 animate-chilli-jump-alt" style={{ "--rest-rot": "-16deg" } as React.CSSProperties}>
          <PepBasil className="w-12 h-12" />
        </div>
        <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 bg-[#FFFAF0] rounded-3xl comic-heavy comic-shadow-lg p-6 sm:p-8">
            <div className="inline-flex gap-1 p-1 rounded-full bg-[#F3EAD6] comic-border mb-5">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("start");
                  setAuthError(null);
                }}
                className={`px-4 py-1.5 rounded-full text-xs font-black uppercase cursor-pointer transition ${
                  authMode === "start" ? "bg-[#11110F] text-[#FFC521]" : "text-[#5A5344]"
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
                className={`px-4 py-1.5 rounded-full text-xs font-black uppercase cursor-pointer transition ${
                  authMode === "login" ? "bg-[#11110F] text-[#FFC521]" : "text-[#5A5344]"
                }`}
              >
                Sign in
              </button>
            </div>

            <h2 className="font-display text-3xl uppercase text-[#11110F] leading-none mb-2">
              {authMode === "start" ? "3 fields. Then eat." : "Welcome back!"}
            </h2>
            <p className="text-xs font-semibold text-[#5A5344] mb-5">
              Set allergies, address &amp; budget anytime inside your profile after browsing.
            </p>

            {authError && (
              <div className="mb-4 px-3.5 py-2.5 rounded-2xl bg-red-100 border-2 border-[#FE1701] text-[#8F0A00] text-xs font-bold">
                {authError}
              </div>
            )}

            <form onSubmit={handleQuickStart} className="space-y-3.5">
              {authMode === "start" && (
                <label className="block">
                  <span className="text-xs font-black uppercase text-[#11110F]">City</span>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="mt-1 w-full px-4 py-2.5 rounded-xl bg-white comic-border text-sm font-bold text-[#11110F]"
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
                <span className="text-xs font-black uppercase text-[#11110F]">Email</span>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="priya@example.com"
                  className="mt-1 w-full px-4 py-2.5 rounded-xl bg-white comic-border text-sm font-semibold text-[#11110F]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-black uppercase text-[#11110F]">Password</span>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="mt-1 w-full px-4 py-2.5 rounded-xl bg-white comic-border text-sm font-semibold text-[#11110F]"
                />
              </label>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3.5 rounded-xl bg-[#11110F] hover:bg-[#E23744] text-[#FFFAF0] font-display text-base uppercase pal-btn flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                {authMode === "start" ? "Enter the kitchen →" : "Sign in →"}
              </button>
            </form>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <h3 className="font-display text-2xl sm:text-3xl uppercase text-[#11110F]">
              Or grab a one-click tasting pass:
            </h3>
            {DEMO_TICKETS.map((t) => (
              <button
                key={t.label}
                type="button"
                disabled={authLoading}
                onClick={() => handleDemoTicket(t)}
                className="group w-full p-3.5 rounded-2xl bg-[#FFFAF0] hover:bg-[#11110F] text-[#11110F] hover:text-[#FFC521] comic-heavy comic-shadow flex items-center gap-4 cursor-pointer transition"
              >
                <img
                  src={t.img}
                  alt={t.label}
                  className="w-16 h-16 rounded-2xl object-cover shrink-0 comic-border sticker animate-pic-bounce"
                  style={{ "--base-rot": "-3deg" } as React.CSSProperties}
                />
                <div className="text-left flex-1">
                  <div className="font-display text-lg uppercase leading-tight">{t.label}</div>
                  <div className="font-mono-num text-xs font-bold mt-0.5 text-[#FF6500] group-hover:text-[#FFFAF0]">
                    {t.city} · Budget ₹{t.budget}
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </section>

      <WaveDivider topColor="#FFC521" bottomColor="#FE1701" />

      {/* === VIVID FIRE-RED FOOTER (#FE1701) === */}
      <footer className="reveal-band relative bg-[#FE1701] text-[#11110F] px-4 sm:px-6 pt-12 pb-8 overflow-hidden">
        <div className="pointer-events-none hidden md:block absolute top-6 left-12 animate-chilli-jump" style={{ "--rest-rot": "-20deg" } as React.CSSProperties}>
          <PepChilliGreen className="w-16 h-16" style={{ "--rest-rot": "-20deg" } as React.CSSProperties} />
        </div>
        <div className="pointer-events-none hidden md:block absolute top-8 right-14 animate-spin-slow">
          <PepLemon className="w-14 h-14" />
        </div>
        <div className="max-w-6xl mx-auto text-center space-y-4">
          <p className="font-hand text-3xl font-bold text-[#FFFAF0]">
            Stay hungry. Stay safe.
          </p>
          <div className="font-display text-6xl sm:text-8xl lg:text-[9rem] leading-none tracking-tight text-[#11110F] select-none">
            TWIGGY™
          </div>
          <div className="pt-4 border-t-2 border-[#11110F]/25 flex flex-wrap items-center justify-between gap-2 text-xs font-black uppercase text-[#FFFAF0]">
            <span>All-India map pin · 120 kitchens</span>
            <span>Dinner got company.</span>
          </div>
        </div>
      </footer>

      {locationOpen && (
        <LocationPickerModal
          currentCity={city}
          currentAddress={customAddress}
          onClose={() => setLocationOpen(false)}
          onConfirm={({ city: nearestHub, address: nextAddress, label }) => {
            setCity(nearestHub);
            setCustomAddress(nextAddress);
            setCityLabel(label || nearestHub);
          }}
        />
      )}
    </div>
  );
}
