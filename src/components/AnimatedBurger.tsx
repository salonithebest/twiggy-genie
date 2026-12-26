"use client";

import { useState } from "react";

interface AnimatedBurgerProps {
  size?: "sm" | "md" | "lg";
  interactive?: boolean;
  showCaption?: boolean;
}

/**
 * Layer-by-layer assembling cheesy burger SVG.
 * Bottom bun -> crisp lettuce -> seared patty -> dripping cheddar -> tomato -> sesame top bun.
 * Uses only sharp rectangular caption badges (zero pills/ovals).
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
      <svg
        key={replayKey}
        viewBox="0 0 260 210"
        className={`${widthClass} h-auto drop-shadow-[0_18px_0_rgba(0,0,0,0.45)]`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* 1. Bottom toasted bun */}
        <g className="burger-layer-1">
          <path
            d="M36 154 H224 V168 C224 182 211 190 194 190 H66 C49 190 36 182 36 168 Z"
            fill="#DC7E1F"
            stroke="#0A0A0A"
            strokeWidth="4"
          />
          <rect x="44" y="158" width="172" height="6" fill="#F8C67B" opacity="0.6" />
        </g>

        {/* 2. Crisp acid-lime lettuce */}
        <g className="burger-layer-2">
          <path
            d="M26 150 L44 140 L62 152 L82 139 L104 152 L128 139 L152 152 L176 139 L198 152 L218 140 L236 150 L226 161 L36 161 Z"
            fill="#C8FF00"
            stroke="#0A0A0A"
            strokeWidth="3"
            strokeLinejoin="miter"
          />
        </g>

        {/* 3. Juicy seared patty */}
        <g className="burger-layer-3">
          <rect
            x="30"
            y="120"
            width="200"
            height="30"
            fill="#4A210D"
            stroke="#0A0A0A"
            strokeWidth="4"
          />
          <rect x="54" y="128" width="28" height="5" fill="#1F0B03" />
          <rect x="114" y="132" width="32" height="5" fill="#1F0B03" />
          <rect x="176" y="128" width="28" height="5" fill="#1F0B03" />
        </g>

        {/* 4. Melty butter-yellow cheddar drip */}
        <g className="burger-layer-4">
          <path
            d="M32 114 H228 V126 H208 L198 144 L188 126 H162 L148 152 L134 126 H104 L92 142 L80 126 H32 Z"
            fill="#FFD60A"
            stroke="#0A0A0A"
            strokeWidth="3.5"
            strokeLinejoin="miter"
          />
        </g>

        {/* 5. Heat-orange tomato slices */}
        <g className="burger-layer-5">
          <rect x="44" y="101" width="84" height="14" fill="#FF4D12" stroke="#0A0A0A" strokeWidth="3" />
          <rect x="132" y="101" width="84" height="14" fill="#FF4D12" stroke="#0A0A0A" strokeWidth="3" />
        </g>

        {/* 6. Golden sesame top bun */}
        <g className="burger-layer-6">
          <path
            d="M34 98 C34 44 74 20 130 20 C186 20 226 44 226 98 Z"
            fill="#F5A641"
            stroke="#0A0A0A"
            strokeWidth="4"
          />
          <rect x="78" y="46" width="12" height="4" fill="#FFF4E0" />
          <rect x="118" y="34" width="12" height="4" fill="#FFF4E0" />
          <rect x="158" y="44" width="12" height="4" fill="#FFF4E0" />
          <rect x="102" y="64" width="12" height="4" fill="#FFF4E0" />
          <rect x="148" y="62" width="12" height="4" fill="#FFF4E0" />
        </g>
      </svg>

      {showCaption && (
        <span className="mt-2 px-2.5 py-1 bg-[#0A0A0A] border-2 border-[#FFD60A] font-mono-num text-[10px] font-bold uppercase text-[#FFD60A] shadow-hard">
          Tap to rebuild burger
        </span>
      )}
    </button>
  );
}
