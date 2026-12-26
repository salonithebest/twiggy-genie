"use client";

import { useState } from "react";
import AnimatedBurger from "./AnimatedBurger";

interface SectionBurgerTrackerProps {
  section: "chat" | "explore" | "orders";
}

const POSITIONS = {
  chat: {
    pos: "bottom-24 right-4 lg:right-[34.5%]",
    bubble: "Craving something cheesy? 🧀",
  },
  explore: {
    pos: "bottom-8 right-6 lg:right-[35%]",
    bubble: "120+ kitchens waiting! 🔥",
  },
  orders: {
    pos: "bottom-12 right-8 lg:right-[35.5%]",
    bubble: "Hot food on the way! 🛵",
  },
};

/**
 * Playful bouncing mini-burger companion that smoothly glides to a new spot
 * whenever the user switches sections (Chat -> Explore -> Orders).
 */
export default function SectionBurgerTracker({ section }: SectionBurgerTrackerProps) {
  const [popping, setPopping] = useState(false);
  const [showBubble, setShowBubble] = useState(true);
  const target = POSITIONS[section];

  return (
    <div
      className={`hidden md:flex fixed z-30 flex-col items-end gap-1 transition-all duration-700 ease-out pointer-events-none ${target.pos}`}
    >
      {showBubble && (
        <div className="px-3 py-1 rounded-full bg-[#FFC900] text-[#0B0D0B] text-[11px] font-extrabold shadow-lg border-2 border-[#0B0D0B] whitespace-nowrap">
          {target.bubble}
        </div>
      )}
      <div
        onClick={() => {
          setPopping(true);
          setShowBubble(true);
          setTimeout(() => setPopping(false), 600);
        }}
        className={`pointer-events-auto cursor-pointer ${
          popping ? "animate-burger-pop" : "animate-burger-bounce"
        }`}
      >
        <AnimatedBurger size="sm" interactive />
      </div>
    </div>
  );
}
