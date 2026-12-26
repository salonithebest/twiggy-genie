"use client";

import { useState } from "react";

interface AnimatedBurgerProps {
  size?: "sm" | "md" | "lg";
  interactive?: boolean;
  showCaption?: boolean;
}

/**
 * Custom animated cheesy burger that builds itself layer-by-layer:
 * 1) Bottom toasted bun -> 2) Crispy lettuce -> 3) Sizzling patty ->
 * 4) Melty dripping cheddar cheese -> 5) Tomato + onion -> 6) Sesame top bun!
 * Click to replay the drop animation anytime.
 */
export default function AnimatedBurger({
  size = "lg",
  interactive = true,
  showCaption = false,
}: AnimatedBurgerProps) {
  const [replayKey, setReplayKey] = useState(0);

  const widthClass =
    size === "sm" ? "w-20" : size === "md" ? "w-44" : "w-64 sm:w-72";

  return (
    <button
      type="button"
      onClick={() => interactive && setReplayKey((k) => k + 1)}
      title={interactive ? "Click to rebuild the cheesy burger!" : undefined}
      className={`group relative inline-flex flex-col items-center focus:outline-none ${
        interactive ? "cursor-pointer" : "cursor-default"
      }`}
    >
      {/* Warm appetizing glow behind burger */}
      <div className="absolute -inset-6 rounded-full bg-gradient-to-tr from-[#FF5E1A]/25 via-[#FFC900]/25 to-[#00C853]/15 blur-2xl pointer-events-none" />

      {/* Rising steam wisps */}
      <div className="relative flex justify-center gap-4 -mb-2 h-6 pointer-events-none">
        <span className="w-1.5 h-6 rounded-full bg-white/30 blur-[2px] animate-steam-1" />
        <span className="w-1.5 h-7 rounded-full bg-white/35 blur-[2px] animate-steam-2" />
        <span className="w-1.5 h-5 rounded-full bg-white/25 blur-[2px] animate-steam-3" />
      </div>

      {/* Assembling Burger SVG */}
      <svg
        key={replayKey}
        viewBox="0 0 260 210"
        className={`${widthClass} h-auto drop-shadow-[0_24px_24px_rgba(0,0,0,0.65)] transition-transform duration-300 group-hover:scale-105`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="bunTop" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F5A641" />
            <stop offset="65%" stopColor="#DC7E1F" />
            <stop offset="100%" stopColor="#B85C0E" />
          </linearGradient>
          <linearGradient id="bunBottom" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E4963B" />
            <stop offset="100%" stopColor="#9E4B0C" />
          </linearGradient>
          <linearGradient id="pattyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6D3618" />
            <stop offset="50%" stopColor="#4A210D" />
            <stop offset="100%" stopColor="#2F1307" />
          </linearGradient>
          <linearGradient id="cheeseGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFE14D" />
            <stop offset="100%" stopColor="#FF9E00" />
          </linearGradient>
          <linearGradient id="lettuceGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#22C55E" />
            <stop offset="50%" stopColor="#4ADE80" />
            <stop offset="100%" stopColor="#15803D" />
          </linearGradient>
        </defs>

        {/* Ground shadow */}
        <ellipse cx="130" cy="196" rx="98" ry="11" fill="rgba(0,0,0,0.45)" />

        {/* 1. BOTTOM TOASTED BUN (drops first!) */}
        <g className="burger-layer-1">
          <path
            d="M36 154 H224 V168 C224 182 211 190 194 190 H66 C49 190 36 182 36 168 Z"
            fill="url(#bunBottom)"
            stroke="#592806"
            strokeWidth="3"
          />
          <rect x="44" y="156" width="172" height="7" rx="3.5" fill="#F8C67B" opacity="0.55" />
        </g>

        {/* 2. CRISPY LETTUCE */}
        <g className="burger-layer-2">
          <path
            d="M26 150 C34 138 48 142 56 150 C66 138 82 140 92 150 C104 136 120 138 130 148 C142 136 158 138 170 150 C180 138 196 138 206 150 C216 140 228 140 234 150 C236 158 228 164 218 160 C208 166 192 166 182 159 C170 167 154 167 142 159 C130 167 114 167 102 159 C90 167 74 167 62 159 C50 166 36 164 28 158 Z"
            fill="url(#lettuceGrad)"
            stroke="#0C4A22"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </g>

        {/* 3. JUICY SEARED PATTY */}
        <g className="burger-layer-3">
          <rect
            x="30"
            y="120"
            width="200"
            height="32"
            rx="14"
            fill="url(#pattyGrad)"
            stroke="#1F0B03"
            strokeWidth="3"
          />
          {/* Grill marks */}
          <rect x="60" y="130" width="22" height="5" rx="2.5" fill="#2A0F05" transform="rotate(-12 60 130)" />
          <rect x="108" y="132" width="26" height="5" rx="2.5" fill="#2A0F05" transform="rotate(-10 108 132)" />
          <rect x="166" y="130" width="24" height="5" rx="2.5" fill="#2A0F05" transform="rotate(-12 166 130)" />
        </g>

        {/* 4. MELTY DRIPPING CHEDDAR CHEESE */}
        <g className="burger-layer-4">
          <path
            d="M32 114 H228 V124 C220 124 214 128 210 137 C207 144 201 144 198 136 C194 127 186 124 176 124 C162 124 155 130 148 147 C144 156 136 156 133 145 C129 131 122 124 108 124 C95 124 89 128 84 140 C81 147 74 147 71 139 C67 128 60 124 48 124 H32 Z"
            fill="url(#cheeseGrad)"
            stroke="#9C5700"
            strokeWidth="2.5"
            strokeLinejoin="round"
            className="animate-cheese-drip"
          />
          <rect x="46" y="117" width="140" height="4" rx="2" fill="#FFF2A8" opacity="0.7" />
        </g>

        {/* 5. TOMATO SLICES & ONION RINGS */}
        <g className="burger-layer-5">
          <rect
            x="44"
            y="102"
            width="92"
            height="15"
            rx="7"
            fill="#EF4444"
            stroke="#7F1D1D"
            strokeWidth="2.5"
          />
          <rect
            x="126"
            y="102"
            width="90"
            height="15"
            rx="7"
            fill="#DC2626"
            stroke="#7F1D1D"
            strokeWidth="2.5"
          />
          <ellipse cx="90" cy="109" rx="18" ry="3" fill="#FCA5A5" opacity="0.6" />
          <ellipse cx="171" cy="109" rx="18" ry="3" fill="#FCA5A5" opacity="0.6" />
          {/* Onion peek */}
          <path d="M58 102 C82 95 106 95 130 102" stroke="#E9D5FF" strokeWidth="5" strokeLinecap="round" />
          <path d="M138 102 C160 95 182 95 204 102" stroke="#D8B4FE" strokeWidth="5" strokeLinecap="round" />
        </g>

        {/* 6. SESAME-SEEDED GOLDEN TOP BUN (lands last!) */}
        <g className="burger-layer-6">
          <path
            d="M34 98 C34 44 74 20 130 20 C186 20 226 44 226 98 C226 105 220 108 212 108 H48 C40 108 34 105 34 98 Z"
            fill="url(#bunTop)"
            stroke="#592806"
            strokeWidth="3"
          />
          {/* Glossy highlight arc */}
          <path
            d="M56 76 C62 46 88 32 126 30"
            stroke="#FFE0A3"
            strokeWidth="7"
            strokeLinecap="round"
            opacity="0.55"
          />
          {/* Golden sesame seeds */}
          <ellipse cx="88" cy="48" rx="6" ry="3" fill="#FFF7D6" transform="rotate(-20 88 48)" />
          <ellipse cx="122" cy="39" rx="6" ry="3" fill="#FFF7D6" transform="rotate(14 122 39)" />
          <ellipse cx="158" cy="44" rx="6" ry="3" fill="#FFF7D6" transform="rotate(-10 158 44)" />
          <ellipse cx="186" cy="58" rx="6" ry="3" fill="#FFF7D6" transform="rotate(24 186 58)" />
          <ellipse cx="106" cy="64" rx="6" ry="3" fill="#FFF7D6" transform="rotate(18 106 64)" />
          <ellipse cx="144" cy="62" rx="6" ry="3" fill="#FFF7D6" transform="rotate(-16 144 62)" />
          <ellipse cx="72" cy="70" rx="5.5" ry="2.8" fill="#FFF7D6" transform="rotate(-28 72 70)" />
          <ellipse cx="174" cy="76" rx="5.5" ry="2.8" fill="#FFF7D6" transform="rotate(12 174 76)" />
        </g>
      </svg>

      {showCaption && (
        <span className="mt-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1C211C] border border-[#FFC900]/40 text-[11px] font-bold text-[#FFC900]">
          Tap to drop the cheese again 🧀
        </span>
      )}
    </button>
  );
}
