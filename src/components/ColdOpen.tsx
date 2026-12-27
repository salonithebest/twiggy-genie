"use client";

import { useEffect, useState } from "react";

interface ColdOpenProps {
  onComplete: () => void;
}

/**
 * Pep Pals-inspired bright #FD6300 preloader with counter 0 -> 100
 * and "SKIP INTRO ↗" button.
 */
export default function ColdOpen({ onComplete }: ColdOpenProps) {
  const [count, setCount] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      const t = setTimeout(onComplete, 200);
      return () => clearTimeout(t);
    }

    const start = Date.now();
    const duration = 1250;
    const raf = setInterval(() => {
      const pct = Math.min(100, Math.round(((Date.now() - start) / duration) * 100));
      setCount(pct);
      if (pct >= 100) {
        clearInterval(raf);
        setLeaving(true);
        setTimeout(onComplete, 350);
      }
    }, 30);

    return () => clearInterval(raf);
  }, [onComplete]);

  return (
    <div
      className={`fixed inset-0 z-[100] bg-[#FD6300] text-[#11110F] flex flex-col items-center justify-between p-6 sm:p-10 transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] ${
        leaving ? "-translate-y-full" : "translate-y-0"
      }`}
      role="dialog"
      aria-label="Loading Twiggy"
    >
      <div className="w-full flex items-center justify-between">
        <span className="font-display text-2xl sm:text-3xl tracking-tight">TWIGGY™</span>
        <button
          type="button"
          onClick={() => {
            setLeaving(true);
            setTimeout(onComplete, 180);
          }}
          className="px-4 py-1.5 rounded-full bg-[#FFFAF0] text-[#11110F] comic-border comic-shadow-sm text-xs font-extrabold uppercase cursor-pointer hover:bg-[#FFC521] transition"
        >
          Skip intro ↗
        </button>
      </div>

      <div className="text-center space-y-2">
        <div className="font-display text-6xl sm:text-9xl leading-none animate-bottle-drop">
          {count}%
        </div>
        <p className="font-hand text-2xl sm:text-3xl font-bold">
          Dropping fresh cheese &amp; sizzling spice...
        </p>
      </div>

      <div className="w-full max-w-md h-4 rounded-full bg-[#FFFAF0] comic-border overflow-hidden">
        <div
          className="h-full bg-[#11110F] transition-all duration-75"
          style={{ width: `${count}%` }}
        />
      </div>
    </div>
  );
}
