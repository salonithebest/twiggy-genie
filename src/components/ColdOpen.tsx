"use client";

import { useEffect, useState } from "react";
import { AromaWisps, PepChilliGreen, PepChilliRed, PepSpark } from "./PepIngredients";

interface ColdOpenProps {
  onComplete: () => void;
}

/**
 * Unforgettable Pep Pals-style Cold Open:
 * 1. Cheerful foodie lifts a sizzling cheesy pizza slice to his mouth
 * 2. Pizza slides right into his mouth with steam + "CHOMP!" starburst
 * 3. Camera zooms STRAIGHT INTO his open mouth to burst open the whole landing page!
 */
export default function ColdOpen({ onComplete }: ColdOpenProps) {
  const [phase, setPhase] = useState<"bite" | "chomp" | "zoom">("bite");

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      const t = setTimeout(onComplete, 180);
      return () => clearTimeout(t);
    }

    const t1 = setTimeout(() => setPhase("chomp"), 1350);
    const t2 = setTimeout(() => setPhase("zoom"), 1950);
    const t3 = setTimeout(onComplete, 2850);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onComplete]);

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden transition-colors duration-500 ${
        phase === "zoom" ? "bg-[#FF6500]/10 pointer-events-none" : "bg-[#FF6500]"
      }`}
      role="dialog"
      aria-label="Twiggy opening animation"
    >
      {/* Top branding + Skip button */}
      {phase !== "zoom" && (
        <div className="absolute top-6 inset-x-6 flex items-center justify-between z-30">
          <span className="font-display text-2xl sm:text-3xl tracking-tight text-[#11110F]">
            TWIGGY<span className="text-[#FFFAF0]">™</span>
          </span>
          <button
            type="button"
            onClick={onComplete}
            className="pal-btn px-4 py-1.5 rounded-full bg-[#FFFAF0] text-[#11110F] text-xs font-extrabold uppercase cursor-pointer hover:bg-[#FFC521]"
          >
            Skip intro ↗
          </button>
        </div>
      )}

      {/* Floating decorative chillies around the foodie */}
      {phase !== "zoom" && (
        <>
          <div className="pointer-events-none absolute top-24 left-8 sm:left-20 animate-chilli-jump">
            <PepChilliRed className="w-16 h-16 sm:w-20 sm:h-20" style={{ "--rest-rot": "-22deg" } as React.CSSProperties} />
          </div>
          <div className="pointer-events-none absolute top-32 right-8 sm:right-20 animate-chilli-jump-alt">
            <PepChilliGreen className="w-14 h-14 sm:w-18 sm:h-18" style={{ "--rest-rot": "20deg" } as React.CSSProperties} />
          </div>
          <div className="pointer-events-none absolute bottom-28 left-12 animate-spark-pop">
            <PepSpark className="w-10 h-10" color="#FFC521" />
          </div>
          <div className="pointer-events-none absolute bottom-24 right-14 animate-spark-pop">
            <PepSpark className="w-9 h-9" color="#FFFAF0" />
          </div>
        </>
      )}

      {/* Camera Zoom Wrapper anchored EXACTLY at the character's open mouth! */}
      <div
        className={`relative flex flex-col items-center justify-center ${
          phase === "zoom" ? "animate-mouth-zoom" : ""
        }`}
      >
        {/* Subtle rising aroma smoke */}
        {phase !== "zoom" && <AromaWisps className="-mb-6 relative z-20" />}

        {/* Hand-inked Comic Foodie Guy Eating Pizza */}
        <svg
          viewBox="0 0 360 360"
          className="w-[300px] h-[300px] sm:w-[360px] sm:h-[360px] drop-shadow-[0_14px_0_rgba(17,17,15,0.22)]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Radiant comic sunburst ring behind head */}
          <circle cx="180" cy="180" r="142" fill="#FFC521" stroke="#11110F" strokeWidth="7" />

          {/* Shirt shoulders */}
          <path
            d="M84 328 C92 276 128 258 180 258 C232 258 268 276 276 328"
            fill="#5AC52F"
            stroke="#11110F"
            strokeWidth="7"
            strokeLinecap="round"
          />

          {/* Ears */}
          <circle cx="94" cy="182" r="21" fill="#F6B88D" stroke="#11110F" strokeWidth="6" />
          <circle cx="266" cy="182" r="21" fill="#F6B88D" stroke="#11110F" strokeWidth="6" />

          {/* Head */}
          <ellipse cx="180" cy="176" rx="88" ry="96" fill="#FFCA9E" stroke="#11110F" strokeWidth="7" />

          {/* Playful spiky comic hair */}
          <path
            d="M94 148 C90 98 124 62 178 60 C216 58 248 74 264 114 C274 108 282 118 274 132 C270 140 264 146 260 150 C244 114 218 104 182 108 C142 112 118 122 94 148 Z"
            fill="#11110F"
          />
          <path d="M148 72 L162 46 L176 68" fill="#11110F" />
          <path d="M180 68 L202 42 L208 72" fill="#11110F" />

          {/* Cute eyebrows */}
          <path
            d={phase === "chomp" ? "M130 132 Q146 120 160 132" : "M130 136 Q146 128 160 136"}
            stroke="#11110F"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d={phase === "chomp" ? "M200 132 Q216 120 230 132" : "M200 136 Q216 128 230 136"}
            stroke="#11110F"
            strokeWidth="6"
            strokeLinecap="round"
          />

          {/* Eyes — light up / happy squint on CHOMP */}
          {phase === "chomp" ? (
            <>
              <path d="M132 158 Q145 144 158 158" stroke="#11110F" strokeWidth="6.5" strokeLinecap="round" />
              <path d="M202 158 Q215 144 228 158" stroke="#11110F" strokeWidth="6.5" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="145" cy="154" r="14" fill="#FFFAF0" stroke="#11110F" strokeWidth="5" />
              <circle cx="148" cy="156" r="7" fill="#11110F" />
              <circle cx="151" cy="152" r="2.5" fill="#FFFAF0" />
              <circle cx="215" cy="154" r="14" fill="#FFFAF0" stroke="#11110F" strokeWidth="5" />
              <circle cx="212" cy="156" r="7" fill="#11110F" />
              <circle cx="215" cy="152" r="2.5" fill="#FFFAF0" />
            </>
          )}

          {/* Happy blush cheeks */}
          <ellipse cx="122" cy="184" rx="14" ry="8" fill="#FE1701" opacity="0.28" />
          <ellipse cx="238" cy="184" rx="14" ry="8" fill="#FE1701" opacity="0.28" />

          {/* Nose */}
          <path d="M174 176 Q180 186 188 178" stroke="#11110F" strokeWidth="4.5" strokeLinecap="round" />

          {/* BIG OPEN MOUTH — exact portal center (180, 216) => 50% 60%! */}
          <g>
            <ellipse
              cx="180"
              cy="218"
              rx={phase === "chomp" ? 42 : 48}
              ry={phase === "zoom" ? 56 : phase === "chomp" ? 28 : 42}
              fill={phase === "zoom" ? "#FF6500" : "#11110F"}
              stroke="#11110F"
              strokeWidth="7"
            />
            {/* Inside tongue & bright teeth */}
            {phase !== "zoom" && (
              <>
                <rect x="148" y="185" width="64" height="14" rx="6" fill="#FFFAF0" stroke="#11110F" strokeWidth="3.5" />
                <ellipse cx="180" cy="236" rx="26" ry="13" fill="#FE1701" />
              </>
            )}
          </g>

          {/* Moving Pizza Slice flying RIGHT INTO HIS MOUTH! */}
          {phase === "bite" && (
            <g className="animate-pizza-to-mouth">
              {/* Cheesy pizza slice */}
              <path
                d="M150 188 L234 156 L220 242 Z"
                fill="#FFC521"
                stroke="#11110F"
                strokeWidth="5.5"
                strokeLinejoin="round"
              />
              {/* Crust */}
              <path
                d="M234 156 Q244 198 220 242 L206 234 Q224 198 218 164 Z"
                fill="#FF6500"
                stroke="#11110F"
                strokeWidth="5"
                strokeLinejoin="round"
              />
              {/* Stretchy melted cheese drip */}
              <path d="M168 194 Q174 218 182 204 Q190 226 198 202" fill="#FFE55C" stroke="#11110F" strokeWidth="3" />
              {/* Pepperoni */}
              <circle cx="198" cy="186" r="7" fill="#FE1701" stroke="#11110F" strokeWidth="3" />
              <circle cx="204" cy="212" r="6.5" fill="#FE1701" stroke="#11110F" strokeWidth="3" />
              <circle cx="182" cy="196" r="5" fill="#FE1701" stroke="#11110F" strokeWidth="2.5" />
              {/* Basil dot */}
              <circle cx="192" cy="208" r="3.5" fill="#5AC52F" stroke="#11110F" strokeWidth="2" />
            </g>
          )}
        </svg>

        {/* CHOMP! Starburst Comic Bubble */}
        {phase === "chomp" && (
          <div className="animate-chomp-pop absolute -top-2 -right-4 sm:-right-12 px-5 py-2 rounded-full bg-[#FFFAF0] comic-heavy comic-shadow -rotate-6 z-30">
            <span className="font-display text-2xl sm:text-3xl text-[#FE1701] uppercase">
              YUM!
            </span>
          </div>
        )}
      </div>

      {/* Caption underneath */}
      {phase !== "zoom" && (
        <p className="mt-5 font-hand text-3xl sm:text-4xl font-bold text-[#FFFAF0] drop-shadow-[2px_3px_0_#11110F] text-center">
          {phase === "bite" ? "Open wide... here comes the slice!" : "Mmm! Diving straight in..."}
        </p>
      )}
    </div>
  );
}
