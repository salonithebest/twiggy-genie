"use client";

import React from "react";

interface SvgProps {
  className?: string;
  style?: React.CSSProperties;
}

/** Comic-inked Pep Pals red chilli pepper */
export function PepChilliRed({ className = "w-14 h-14", style }: SvgProps) {
  return (
    <svg
      viewBox="0 0 80 80"
      className={`drop-shadow-[3px_4px_0_rgba(17,17,15,0.3)] ${className}`}
      style={style}
      fill="none"
      aria-hidden="true"
    >
      {/* Green curved stem */}
      <path
        d="M52 16 C56 9 63 8 68 12"
        stroke="#11110F"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M52 16 C56 9 63 8 68 12"
        stroke="#5AC52F"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Calyx cap */}
      <path
        d="M44 21 C47 13 57 12 60 20 C56 23 48 25 44 21 Z"
        fill="#5AC52F"
        stroke="#11110F"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Glossy curved chilli body */}
      <path
        d="M45 21 C34 26 24 41 18 58 C15 66 20 71 27 67 C41 58 55 41 59 23 C55 24 49 24 45 21 Z"
        fill="#FE1701"
        stroke="#11110F"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* Comic shine */}
      <path
        d="M44 28 C37 33 29 45 25 56"
        stroke="#FFFAF0"
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity="0.72"
      />
      <circle cx="23" cy="61" r="2" fill="#FFFAF0" opacity="0.75" />
    </svg>
  );
}

/** Comic-inked green jalapeño / chilli */
export function PepChilliGreen({ className = "w-12 h-12", style }: SvgProps) {
  return (
    <svg
      viewBox="0 0 80 80"
      className={`drop-shadow-[3px_4px_0_rgba(17,17,15,0.28)] ${className}`}
      style={style}
      fill="none"
      aria-hidden="true"
    >
      <path d="M26 17 C22 10 15 9 11 14" stroke="#11110F" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M26 17 C22 10 15 9 11 14" stroke="#328F1A" strokeWidth="2.6" strokeLinecap="round" />
      <path
        d="M35 22 C31 14 21 13 19 21 C24 25 30 25 35 22 Z"
        fill="#328F1A"
        stroke="#11110F"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M34 22 C46 27 57 42 62 59 C64 67 59 71 52 67 C37 58 24 41 20 24 C25 25 30 25 34 22 Z"
        fill="#5AC52F"
        stroke="#11110F"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M34 29 C41 35 49 45 53 56"
        stroke="#E9FFCF"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.78"
      />
    </svg>
  );
}

/** Comic basil leaf */
export function PepBasil({ className = "w-11 h-11", style }: SvgProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`drop-shadow-[2px_3px_0_rgba(17,17,15,0.25)] ${className}`}
      style={style}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 52 C14 28 30 12 52 12 C52 34 36 50 12 52 Z"
        fill="#5AC52F"
        stroke="#11110F"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path d="M12 52 L43 21" stroke="#11110F" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M26 38 L25 27 M34 30 L42 31" stroke="#11110F" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Comic garlic clove */
export function PepGarlic({ className = "w-10 h-10", style }: SvgProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`drop-shadow-[2px_3px_0_rgba(17,17,15,0.22)] ${className}`}
      style={style}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M32 10 C35 20 50 26 50 42 C50 51 42 56 32 56 C22 56 14 51 14 42 C14 26 29 20 32 10 Z"
        fill="#FFFAF0"
        stroke="#11110F"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path d="M32 18 C27 28 24 38 25 54" stroke="#11110F" strokeWidth="2" opacity="0.45" />
      <path d="M32 18 C37 28 40 38 39 54" stroke="#11110F" strokeWidth="2" opacity="0.45" />
    </svg>
  );
}

/** Comic citrus / lemon wheel */
export function PepLemon({ className = "w-11 h-11", style }: SvgProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`drop-shadow-[2px_3px_0_rgba(17,17,15,0.24)] ${className}`}
      style={style}
      fill="none"
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="24" fill="#FFC521" stroke="#11110F" strokeWidth="3.2" />
      <circle cx="32" cy="32" r="18" fill="#FFF3A1" stroke="#11110F" strokeWidth="2" />
      <path
        d="M32 14 V50 M14 32 H50 M19 19 L45 45 M45 19 L19 45"
        stroke="#FFC521"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="32" cy="32" r="3.5" fill="#FFFAF0" stroke="#11110F" strokeWidth="1.5" />
    </svg>
  );
}

/** Comic starburst sparkle */
export function PepSpark({ className = "w-8 h-8", color = "#FFC521", style }: SvgProps & { color?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} style={style} fill="none" aria-hidden="true">
      <path
        d="M24 3 L28.5 18.5 L44 24 L28.5 29.5 L24 45 L19.5 29.5 L4 24 L19.5 18.5 Z"
        fill={color}
        stroke="#11110F"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Rising aromatic steam wisps above hot dishes */
export function AromaWisps({ className = "" }: { className?: string }) {
  return (
    <div
      className={`pointer-events-none flex items-end justify-center gap-3 ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 28 70"
        className="w-6 h-14 animate-steam-1 opacity-70"
        style={{ "--drift": "10px" } as React.CSSProperties}
        fill="none"
      >
        <path
          d="M14 66 C4 52 24 40 12 24 C6 15 12 7 15 3"
          stroke="#FFFAF0"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
      <svg
        viewBox="0 0 28 70"
        className="w-7 h-16 animate-steam-2 opacity-80"
        style={{ "--drift": "-8px" } as React.CSSProperties}
        fill="none"
      >
        <path
          d="M14 66 C24 50 4 38 16 20 C21 12 16 6 13 3"
          stroke="#FFFAF0"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
      </svg>
      <svg
        viewBox="0 0 28 70"
        className="w-5 h-12 animate-steam-3 opacity-65"
        style={{ "--drift": "6px" } as React.CSSProperties}
        fill="none"
      >
        <path
          d="M14 66 C6 54 22 42 13 26 C8 16 14 8 16 4"
          stroke="#FFF3C4"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
