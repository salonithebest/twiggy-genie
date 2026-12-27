"use client";

import { Flame } from "lucide-react";

export interface MarqueeDishItem {
  id?: string;
  src: string;
  title: string;
  cuisine: string;
  price: number;
  prompt: string;
}

interface FoodMarqueeProps {
  items: MarqueeDishItem[];
  onPickPrompt?: (prompt: string) => void;
}

/**
 * Sleek rounded pill food marquee strip driven by real city + diet-safe dishes.
 */
export default function FoodMarquee({ items, onPickPrompt }: FoodMarqueeProps) {
  if (items.length === 0) return null;
  const track = [...items, ...items];

  return (
    <div className="marquee-wrapper w-full overflow-hidden select-none bg-[#100F0D]/90 border-b border-white/[0.08] py-2 px-2">
      <div className="animate-marquee-left gap-2.5">
        {track.map((food, idx) => (
          <button
            key={`${food.title}-${idx}`}
            type="button"
            onClick={() => onPickPrompt?.(food.prompt)}
            className="group flex items-center gap-2.5 pr-4 pl-1.5 py-1 rounded-full bg-[#1C1916] hover:bg-[#FFD13B] border border-white/10 hover:border-[#FFD13B] transition-all duration-200 shrink-0 cursor-pointer shadow-sm"
          >
            <img
              src={food.src}
              alt={food.title}
              className="w-9 h-9 rounded-full object-cover shrink-0 ring-2 ring-[#FFD13B]/50 group-hover:ring-[#0D0C0B]"
            />
            <div className="text-left leading-tight">
              <div className="text-xs font-bold text-[#FFF7EA] group-hover:text-[#0D0C0B] whitespace-nowrap">
                {food.title}
              </div>
              <div className="font-mono-num text-[10px] font-semibold text-[#FFD13B] group-hover:text-[#0D0C0B]/80 inline-flex items-center gap-1">
                <Flame className="w-2.5 h-2.5 text-[#FF5722] group-hover:text-[#0D0C0B]" />
                ₹{food.price} · {food.cuisine}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
