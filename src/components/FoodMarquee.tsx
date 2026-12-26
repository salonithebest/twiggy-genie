"use client";

import { ALL_FOOD_GALLERY } from "@/lib/food-images";
import { Flame } from "lucide-react";

interface FoodMarqueeProps {
  onPickPrompt?: (prompt: string) => void;
  variant?: "slim" | "hero";
  reverse?: boolean;
}

export default function FoodMarquee({
  onPickPrompt,
  variant = "slim",
  reverse = false,
}: FoodMarqueeProps) {
  const items = reverse ? [...ALL_FOOD_GALLERY].reverse() : ALL_FOOD_GALLERY;
  const track = [...items, ...items];

  return (
    <div className="marquee-wrapper w-full overflow-hidden select-none">
      <div className={reverse ? "animate-marquee-right gap-3 py-1" : "animate-marquee-left gap-3 py-1"}>
        {track.map((food, idx) => {
          if (variant === "hero") {
            return (
              <div
                key={`${food.title}-${idx}`}
                className="group relative w-48 h-32 rounded-[22px] overflow-hidden shrink-0 border-2 border-[#2A312A] hover:border-[#FFC900] shadow-xl shadow-black/50 transition-all duration-300 hover:-translate-y-1"
              >
                <img
                  src={food.src}
                  alt={food.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D0B] via-[#0B0D0B]/25 to-transparent" />
                <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#FFC900] text-[#0B0D0B] text-[10px] font-black border border-[#0B0D0B]">
                  {food.priceHint}
                </span>
                <div className="absolute bottom-2.5 left-3 right-3">
                  <div className="text-[10px] font-black text-[#FF5E1A] uppercase tracking-wider truncate">
                    {food.tag}
                  </div>
                  <div className="text-xs font-extrabold text-[#FFF7E6] truncate">
                    {food.title}
                  </div>
                </div>
              </div>
            );
          }

          return (
            <button
              key={`${food.title}-${idx}`}
              type="button"
              onClick={() => onPickPrompt?.(food.prompt)}
              className="group flex items-center gap-2.5 pr-4 pl-1.5 py-1.5 rounded-full bg-[#181C18] hover:bg-[#FFC900] border-2 border-[#2A312A] hover:border-[#0B0D0B] transition-all duration-200 shrink-0 cursor-pointer"
            >
              <div className="w-9 h-9 rounded-full overflow-hidden shrink-0 ring-2 ring-[#FFC900] group-hover:ring-[#0B0D0B]">
                <img
                  src={food.src}
                  alt={food.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-115"
                />
              </div>
              <div className="text-left leading-tight">
                <div className="text-xs font-extrabold text-[#FFF7E6] group-hover:text-[#0B0D0B] whitespace-nowrap">
                  {food.title}
                </div>
                <div className="text-[10px] font-bold text-[#FFC900] group-hover:text-[#0B0D0B]/80 inline-flex items-center gap-1">
                  <Flame className="w-2.5 h-2.5" /> {food.priceHint} · Order now
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
