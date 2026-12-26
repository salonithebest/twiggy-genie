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
 * Sharp rectangular cinema poster strip (zero pills, zero circles).
 * Always driven by REAL city-filtered & diet-safe dishes from the API.
 */
export default function FoodMarquee({ items, onPickPrompt }: FoodMarqueeProps) {
  if (items.length === 0) return null;
  const track = [...items, ...items];

  return (
    <div className="marquee-wrapper w-full overflow-hidden select-none bg-[#07090A] border-b-2 border-[#2A3136] py-1.5 px-2">
      <div className="animate-marquee-left gap-2.5">
        {track.map((food, idx) => (
          <button
            key={`${food.title}-${idx}`}
            type="button"
            onClick={() => onPickPrompt?.(food.prompt)}
            className="group flex items-center gap-2.5 pr-3 bg-[#12171A] hover:bg-[#FFD60A] border border-[#2A3136] hover:border-[#0A0A0A] transition shrink-0 cursor-pointer"
          >
            <img
              src={food.src}
              alt={food.title}
              className="w-10 h-10 object-cover shrink-0 border-r border-[#2A3136]"
            />
            <div className="text-left leading-tight">
              <div className="text-xs font-bold text-[#FFF4E0] group-hover:text-[#0A0A0A] whitespace-nowrap">
                {food.title}
              </div>
              <div className="font-mono-num text-[10px] font-bold text-[#FFD60A] group-hover:text-[#0A0A0A] inline-flex items-center gap-1">
                <Flame className="w-2.5 h-2.5 text-[#FF4D12] group-hover:text-[#0A0A0A]" />
                ₹{food.price} · {food.cuisine}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
