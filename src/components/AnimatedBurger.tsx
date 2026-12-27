"use client";

import { useState } from "react";

interface AnimatedBurgerProps {
  size?: "sm" | "md" | "lg";
  interactive?: boolean;
  showCaption?: boolean;
}

/**
 * Glossy, soft-shaded, mouth-watering cheesy burger that builds itself
 * layer-by-layer (bottom bun -> lettuce -> seared patty -> melting cheddar -> tomato -> sesame top bun).
 */
export default function AnimatedBurger({
  size = "lg",
  interactive = true,
  showCaption = false,
}: AnimatedBurgerProps) {
  const [replayKey, setReplayKey] = useState(0);
  const widthClass = size === "sm" ? "w-20" : size === "md" ? "w-44" : "w-64 sm:w-72";

  return (
    <button
      type="button"
      onClick={() => interactive && setReplayKey((k) => k + 1)}
      aria-label="Replay cheesy burger assembly animation"
      className={`group relative inline-flex flex-col items-center focus:outline-none ${
        interactive ? "cursor-pointer" : "cursor-default"
      }`}
    >
      {/* Warm appetizing halo */}
      <div className="pointer-events-none absolute -inset-4 rounded-full bg-gradient-to-tr from-[#FF5722]/25 via-[#FFD13B]/20 to-[#22D36B]/15 blur-2xl" />

      <svg
        key={replayKey}
        viewBox="0 0 260 210"
        className={`${widthClass} h-auto drop-shadow-[0_24px_32px_rgba(0,0,0,0.65)] animate-float-gentle transition-transform duration-300 group-hover:scale-105`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="bunTopSoft" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F8B252" />
            <stop offset="65%" stopColor="#DF8122" />
            <stop offset="100%" stopColor="#B65A10" />
          </linearGradient>
          <linearGradient id="bunBotSoft" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E6993D" />
            <stop offset="100%" stopColor="#A04B0E" />
          </linearGradient>
          <linearGradient id="pattySoft" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7A3C1B" />
            <stop offset="50%" stopColor="#4F230E" />
            <stop offset="100%" stopColor="#2F1307" />
          </linearGradient>
          <linearGradient id="cheeseSoft" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFE45E" />
            <stop offset="100%" stopColor="#FFA200" />
          </linearGradient>
          <linearGradient id="lettuceSoft" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#22C55E" />
            <stop offset="50%" stopColor="#4ADE80" />
            <stop offset="100%" stopColor="#16A34A" />
          </linearGradient>
        </defs>

        <ellipse cx="130" cy="196" rx="92" ry="10" fill="rgba(0,0,0,0.42)" />

        {/* 1. Bottom toasted bun */}
        <g className="burger-layer-1">
          <path
            d="M36 154 H224 V168 C224 182 211 190 194 190 H66 C49 190 36 182 36 168 Z"
            fill="url(#bunBotSoft)"
          />
          <rect x="48" y="156" width="164" height="6" rx="3" fill="#FAD08C" opacity="0.5" />
        </g>

        {/* 2. Wavy fresh lettuce */}
        <g className="burger-layer-2">
          <path
            d="M26 150 C34 138 48 142 56 150 C66 138 82 140 92 150 C104 136 120 138 130 148 C142 136 158 138 170 150 C180 138 196 138 206 150 C216 140 228 140 234 150 C236 158 228 164 218 160 C208 166 192 166 182 159 C170 167 154 167 142 159 C130 167 114 167 102 159 C90 167 74 167 62 159 C50 166 36 164 28 158 Z"
            fill="url(#lettuceSoft)"
          />
        </g>

        {/* 3. Juicy seared patty */}
        <g className="burger-layer-3">
          <rect x="30" y="120" width="200" height="32" rx="14" fill="url(#pattySoft)" />
          <rect x="58" y="130" width="24" height="5" rx="2.5" fill="#2A0F05" transform="rotate(-10 58 130)" />
          <rect x="110" y="132" width="28" height="5" rx="2.5" fill="#2A0F05" transform="rotate(-8 110 132)" />
          <rect x="168" y="130" width="24" height="5" rx="2.5" fill="#2A0F05" transform="rotate(-10 168 130)" />
        </g>

        {/* 4. Melty dripping cheddar */}
        <g className="burger-layer-4">
          <path
            d="M32 114 H228 V124 C220 124 214 128 210 137 C207 144 201 144 198 136 C194 127 186 124 176 124 C162 124 155 130 148 147 C144 156 136 156 133 145 C129 131 122 124 108 124 C95 124 89 128 84 140 C81 147 74 147 71 139 C67 128 60 124 48 124 H32 Z"
            fill="url(#cheeseSoft)"
          />
          <rect x="48" y="117" width="136" height="4" rx="2" fill="#FFF3B0" opacity="0.7" />
        </g>

        {/* 5. Juicy tomato slices */}
        <g className="burger-layer-5">
          <rect x="44" y="102" width="90" height="14" rx="7" fill="#EF4444" />
          <rect x="128" y="102" width="88" height="14" rx="7" fill="#DC2626" />
          <ellipse cx="89" cy="108" rx="18" ry="3" fill="#FCA5A5" opacity="0.55" />
          <ellipse cx="172" cy="108" rx="18" ry="3" fill="#FCA5A5" opacity="0.55" />
        </g>

        {/* 6. Glossy sesame top bun */}
        <g className="burger-layer-6">
          <path
            d="M34 98 C34 44 74 20 130 20 C186 20 226 44 226 98 C226 105 220 108 212 108 H48 C40 108 34 105 34 98 Z"
            fill="url(#bunTopSoft)"
          />
          <path
            d="M56 74 C62 46 88 32 126 30"
            stroke="#FFE5B4"
            strokeWidth="7"
            strokeLinecap="round"
            opacity="0.45"
          />
          <ellipse cx="88" cy="48" rx="6" ry="3" fill="#FFF7D6" transform="rotate(-18 88 48)" />
          <ellipse cx="122" cy="39" rx="6" ry="3" fill="#FFF7D6" transform="rotate(14 122 39)" />
          <ellipse cx="158" cy="44" rx="6" ry="3" fill="#FFF7D6" transform="rotate(-10 158 44)" />
          <ellipse cx="186" cy="58" rx="6" ry="3" fill="#FFF7D6" transform="rotate(24 186 58)" />
          <ellipse cx="106" cy="64" rx="6" ry="3" fill="#FFF7D6" transform="rotate(16 106 64)" />
          <ellipse cx="144" cy="62" rx="6" ry="3" fill="#FFF7D6" transform="rotate(-16 144 62)" />
        </g>
      </svg>

      {showCaption && (
        <span className="mt-2 px-3 py-1 rounded-full bg-black/50 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-[#FFD13B] shadow-md">
          Tap to rebuild burger
        </span>
      )}
    </button>
  );
}
