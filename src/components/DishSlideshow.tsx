"use client";

import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Loader2,
  Pause,
  Play,
  Plus,
  Sparkles,
  Star,
} from "lucide-react";
import { getDishImage } from "@/lib/food-images";
import { formatINR } from "@/lib/utils";
import {
  AromaWisps,
  PepBasil,
  PepChilliGreen,
  PepChilliRed,
  PepGarlic,
  PepLemon,
  PepSpark,
} from "./PepIngredients";

export interface SlideshowDish {
  id: string;
  name: string;
  restaurant_name: string;
  cuisine: string;
  price: number;
  eta_minutes: number;
  veg_type: "veg" | "egg" | "nonveg";
  spice_level?: number;
  rating?: number;
}

interface DishSlideshowProps {
  dishes: SlideshowDish[];
  city: string;
  diet: string;
  onAddToCart: (dish: SlideshowDish) => Promise<void>;
  onAskGenie: (dish: SlideshowDish) => void;
}

const SLIDE_THEMES = [
  { bg: "#FF6500", accent: "#FFC521", pillText: "#11110F", label: "Chef's Drop" },
  { bg: "#5AC52F", accent: "#FFFAF0", pillText: "#11110F", label: "Fresh & Hot" },
  { bg: "#FE1701", accent: "#FFC521", pillText: "#11110F", label: "Fire Pick" },
  { bg: "#FFC521", accent: "#FF6500", pillText: "#FFFAF0", label: "Crowd Love" },
  { bg: "#E23744", accent: "#FFFAF0", pillText: "#11110F", label: "Fast Bite" },
];

function FssaiDot({ vegType }: { vegType: "veg" | "egg" | "nonveg" }) {
  if (vegType === "veg") return <span className="fssai-veg" title="Vegetarian" />;
  if (vegType === "egg") return <span className="fssai-egg" title="Contains egg" />;
  return <span className="fssai-nonveg" title="Non-vegetarian" />;
}

/**
 * 2027-coded Interactive One-by-One Dish Slideshow Stage.
 * Replaces the horizontal scrolling marquee with a full-height living showcase:
 * - Color-shifting Pep Pals backdrop per dish
 * - Floating, swaying chillies, basil, garlic, lemon & rising aroma steam wisps
 * - Smooth card-slam transition every 4.2s with progress bar, prev/next & pause-on-hover
 * - Zomato-style FSSAI dot, ETA/rating badges & direct ADD+ right into your bag
 */
export default function DishSlideshow({
  dishes,
  city,
  diet,
  onAddToCart,
  onAskGenie,
}: DishSlideshowProps) {
  const list = dishes.slice(0, 8);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    setIndex(0);
  }, [list.length, city, diet]);

  useEffect(() => {
    if (paused || list.length <= 1) return;
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % list.length);
    }, 4200);
    return () => clearInterval(id);
  }, [paused, list.length]);

  if (list.length === 0) {
    return (
      <div className="h-full rounded-3xl bg-[#FF6500] comic-heavy comic-shadow p-6 flex flex-col items-center justify-center text-center text-[#FFFAF0] relative overflow-hidden">
        <PepChilliRed className="w-16 h-16 animate-sway mb-3" />
        <h3 className="font-display text-2xl">Kitchens heating up!</h3>
        <p className="text-sm font-bold text-[#11110F] mt-1 max-w-[240px]">
          Ask Genie on the right for safe {diet} dishes in {city}.
        </p>
      </div>
    );
  }

  const dish = list[index % list.length];
  const theme = SLIDE_THEMES[index % SLIDE_THEMES.length];
  const isLightBg = theme.bg === "#FFC521" || theme.bg === "#5AC52F";
  const dishImg = getDishImage(dish.name, dish.cuisine);

  const prev = () => setIndex((i) => (i - 1 + list.length) % list.length);
  const next = () => setIndex((i) => (i + 1) % list.length);

  const handleAdd = async () => {
    setAdding(true);
    try {
      await onAddToCart(dish);
    } finally {
      setAdding(false);
    }
  };

  return (
    <section
      aria-label="Featured safe dish slideshow"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      style={{ backgroundColor: theme.bg }}
      className="h-full rounded-3xl comic-heavy comic-shadow relative overflow-hidden flex flex-col justify-between p-4 sm:p-5 transition-colors duration-700 select-none"
    >
      {/* Subtle diagonal comic halftone radial */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "radial-gradient(rgba(17,17,15,0.45) 1.5px, transparent 1.5px)",
          backgroundSize: "18px 18px",
        }}
        aria-hidden="true"
      />

      {/* Animated Pep Pals floating ingredients orbiting the dish! */}
      <div className="pointer-events-none absolute top-14 -left-3 z-10 animate-sway">
        <PepChilliRed
          key={`cr-${dish.id}`}
          className="w-16 h-16 sm:w-18 sm:h-18 animate-chilli-drop"
          style={{ "--rest-rot": "-24deg" } as React.CSSProperties}
        />
      </div>
      <div className="pointer-events-none absolute top-24 -right-3 z-10 animate-sway-alt">
        <PepChilliGreen
          key={`cg-${dish.id}`}
          className="w-14 h-14 sm:w-16 sm:h-16 animate-chilli-drop"
          style={{ "--rest-rot": "18deg", animationDelay: "0.08s" } as React.CSSProperties}
        />
      </div>
      <div className="pointer-events-none absolute bottom-44 -left-2 z-10 animate-drift">
        <PepBasil className="w-11 h-11 rotate-12" />
      </div>
      <div className="pointer-events-none absolute bottom-48 right-2 z-10 animate-spin-slow">
        <PepLemon className="w-10 h-10 opacity-95" />
      </div>
      <div className="pointer-events-none absolute top-12 right-12 z-10 animate-spark-pop">
        <PepSpark className="w-7 h-7" color={theme.bg === "#FFC521" ? "#FFFAF0" : "#FFC521"} />
      </div>
      <div className="pointer-events-none absolute bottom-56 left-8 z-10 animate-float-gentle">
        <PepGarlic className="w-8 h-8 -rotate-12" />
      </div>

      {/* Top Bar: Counter + Auto-progress + Pause */}
      <div className="relative z-20 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#11110F] text-[#FFFAF0] text-[10px] font-extrabold uppercase tracking-wider shadow-[2px_2px_0_rgba(255,250,240,0.4)]">
            <Flame className="w-3 h-3 text-[#FFC521]" />
            <span>{theme.label}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="font-mono-num text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#FFFAF0] border-2 border-[#11110F] text-[#11110F]">
              {String(index + 1).padStart(2, "0")} / {String(list.length).padStart(2, "0")}
            </span>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Resume slideshow" : "Pause slideshow"}
              className="w-7 h-7 rounded-full bg-[#FFFAF0] hover:bg-[#FFC521] border-2 border-[#11110F] text-[#11110F] flex items-center justify-center cursor-pointer transition"
            >
              {paused ? <Play className="w-3 h-3 fill-current" /> : <Pause className="w-3 h-3" />}
            </button>
          </div>
        </div>

        {/* Animated Segmented Progress Bar */}
        <div className="flex items-center gap-1.5" role="tablist" aria-label="Choose dish slide">
          {list.map((d, i) => (
            <button
              key={d.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Show ${d.name}`}
              onClick={() => setIndex(i)}
              className="flex-1 h-2 rounded-full bg-[#11110F]/25 border border-[#11110F]/60 overflow-hidden cursor-pointer"
            >
              {i < index ? (
                <div className="w-full h-full bg-[#FFFAF0]" />
              ) : i === index ? (
                <div
                  key={`${dish.id}-${paused}`}
                  className={`w-full h-full bg-[#FFFAF0] ${paused ? "" : "animate-progress-tick"}`}
                />
              ) : null}
            </button>
          ))}
        </div>
      </div>

      {/* Center Stage: Rising Aroma Steam + Slamming Hero Dish Photo */}
      <div className="relative z-20 flex-1 flex flex-col items-center justify-center py-3 min-h-[210px]">
        <div className="relative flex flex-col items-center">
          {/* Aromatic rising smoke right above the hot dish */}
          <AromaWisps className="-mb-3 relative z-30" />

          {/* Tilted Polaroid Comic Dish Frame */}
          <div
            key={dish.id}
            className="animate-slide-slam relative group"
          >
            {/* Crosshatch sketch shadow behind photo */}
            <div className="absolute -inset-2 translate-x-2 translate-y-2 rounded-[2rem] sketch-shadow" />

            <div className="relative w-52 h-52 sm:w-56 sm:h-56 xl:w-60 xl:h-60 rounded-[2rem] overflow-hidden border-[4px] border-[#11110F] shadow-[8px_8px_0_#11110F] bg-[#FFFAF0] -rotate-2 group-hover:rotate-0 transition-transform duration-300">
              <img
                src={dishImg}
                alt={dish.name}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
              />

              {/* Zomato-style top-left cuisine pill */}
              <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-[#11110F] text-[#FFFAF0] text-[10px] font-extrabold uppercase tracking-wide">
                {dish.cuisine}
              </span>

              {/* Price sticker */}
              <span className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-[#FFC521] border-[3px] border-[#11110F] text-[#11110F] font-mono-num text-base font-extrabold shadow-[3px_3px_0_#11110F] rotate-3">
                {formatINR(dish.price)}
              </span>

              {/* Honest Under 30 mins badge ONLY when real ETA < 30 */}
              {dish.eta_minutes < 30 && (
                <span className="absolute bottom-3 left-3 px-2 py-0.5 rounded-full bg-[#5AC52F] border-2 border-[#11110F] text-[#11110F] font-mono-num text-[10px] font-extrabold">
                  {dish.eta_minutes}m
                </span>
              )}
            </div>
          </div>

          {/* Floating handwritten Pep Pals note */}
          <span
            className={`font-hand text-xl sm:text-2xl font-bold mt-4 -rotate-2 ${
              isLightBg ? "text-[#11110F]" : "text-[#FFFAF0]"
            } drop-shadow-[1px_1px_0_rgba(17,17,15,0.2)]`}
          >
            Smells amazing, right?
          </span>
        </div>

        {/* Left/Right Nav Arrows */}
        {list.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Previous dish"
              className="pal-btn absolute left-0 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#FFFAF0] text-[#11110F] flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5 stroke-[2.8]" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next dish"
              className="pal-btn absolute right-0 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#FFFAF0] text-[#11110F] flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-5 h-5 stroke-[2.8]" />
            </button>
          </>
        )}
      </div>

      {/* Bottom Info Card (Zomato clean clarity!) */}
      <div
        key={`info-${dish.id}`}
        className="relative z-20 rounded-2xl bg-[#FFFAF0] comic-heavy comic-shadow-sm p-3.5 space-y-2.5 animate-slide-slam"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <FssaiDot vegType={dish.veg_type} />
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#24963F] text-white font-mono-num text-[10px] font-extrabold">
                {dish.rating ? dish.rating.toFixed(1) : "4.5"}{" "}
                <Star className="w-2.5 h-2.5 fill-white" />
              </span>
              <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#5A5344] font-mono-num">
                <Clock className="w-3 h-3 text-[#FF6500]" />
                {dish.eta_minutes}m
              </span>
            </div>

            <h3 className="font-display text-base sm:text-lg leading-snug text-[#11110F] line-clamp-2">
              {dish.name}
            </h3>
            <p className="text-[11px] font-bold text-[#5A5344] truncate mt-0.5">
              {dish.restaurant_name} · {city}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={adding}
            onClick={() => void handleAdd()}
            className="pal-btn py-2 px-3 rounded-full bg-[#E23744] text-[#FFFAF0] text-xs font-extrabold uppercase tracking-wide inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
          >
            {adding ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Plus className="w-4 h-4 stroke-[3]" />
            )}
            ADD · {formatINR(dish.price)}
          </button>

          <button
            type="button"
            onClick={() => onAskGenie(dish)}
            className="pal-btn py-2 px-3 rounded-full bg-[#FFC521] text-[#11110F] text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Ask Genie
          </button>
        </div>
      </div>
    </section>
  );
}
