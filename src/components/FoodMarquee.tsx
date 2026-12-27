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
 * Playful cream-and-ink Pep Pals style scrolling dish pill strip.
 */
export default function FoodMarquee({ items, onPickPrompt }: FoodMarqueeProps) {
  if (items.length === 0) return null;
  const track = [...items, ...items];

  return (
    <div className="marquee-wrapper w-full overflow-hidden select-none bg-[#FF6500] border-b-3 border-[#11110F] py-2 px-2">
      <div className="animate-marquee-left gap-2.5">
        {track.map((food, idx) => (
          <button
            key={`${food.title}-${idx}`}
            type="button"
            onClick={() => onPickPrompt?.(food.prompt)}
            className="group flex items-center gap-2.5 pr-4 pl-1.5 py-1 rounded-full bg-[#FFFAF0] hover:bg-[#FFC521] comic-border transition-transform hover:-translate-y-0.5 shrink-0 cursor-pointer shadow-[2px_2px_0_#11110F]"
          >
            <img
              src={food.src}
              alt={food.title}
              className="w-8 h-8 rounded-full object-cover shrink-0 border-2 border-[#11110F]"
            />
            <div className="text-left leading-tight">
              <div className="text-xs font-extrabold text-[#11110F] whitespace-nowrap">
                {food.title}
              </div>
              <div className="font-mono-num text-[10px] font-bold text-[#E23744] inline-flex items-center gap-1">
                <Flame className="w-2.5 h-2.5" /> ₹{food.price} · {food.cuisine}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
