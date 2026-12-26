"use client";

import { useEffect, useState } from "react";

interface ColdOpenProps {
  onComplete: () => void;
}

/**
 * Scene 1: ~2-second Cold Open.
 * Black screen -> "TWIGGY." slams in -> hard cut to slow-mo food frame ->
 * cinema letterbox bars slide away to reveal the hero.
 * Skippable; honors prefers-reduced-motion strictly.
 */
export default function ColdOpen({ onComplete }: ColdOpenProps) {
  const [stage, setStage] = useState<"slam" | "cut" | "reveal" | "done">("slam");

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      const t = setTimeout(() => {
        setStage("done");
        onComplete();
      }, 280);
      return () => clearTimeout(t);
    }

    const t1 = setTimeout(() => setStage("cut"), 750);
    const t2 = setTimeout(() => setStage("reveal"), 1450);
    const t3 = setTimeout(() => {
      setStage("done");
      onComplete();
    }, 2100);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onComplete]);

  if (stage === "done") return null;

  return (
    <div
      className="fixed inset-0 z-[100] bg-[#0A0A0A] overflow-hidden"
      role="dialog"
      aria-label="Twiggy intro trailer"
    >
      {/* Hard cut slow-motion cheese / food frame */}
      {stage !== "slam" && (
        <div className="absolute inset-0 bg-[#072128]">
          <img
            src="/images/north-indian.jpg"
            alt="Slow motion steaming Butter Paneer and naan"
            className="w-full h-full object-cover animate-push-in opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#072128]/25 to-[#0A0A0A]/80" />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="font-mono-num text-xs tracking-[0.35em] uppercase px-3 py-1 bg-[#0A0A0A] text-[#FFD60A] border border-[#FFD60A]">
              now showing
            </span>
          </div>
        </div>
      )}

      {/* Slam title frame */}
      {stage === "slam" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <h1 className="font-display text-7xl sm:text-9xl text-[#FFF4E0] tracking-tight animate-title-slam leading-none">
            TWIGGY<span className="text-[#FF4D12]">.</span>
          </h1>
          <div className="mt-3 font-mono-num text-xs uppercase tracking-[0.35em] text-[#FFD60A]">
            a film about dinner
          </div>
        </div>
      )}

      {/* Cinema letterbox bars sliding away on reveal */}
      <div
        className={`absolute top-0 inset-x-0 h-[14vh] bg-[#0A0A0A] border-b border-[#2A3136] ${
          stage === "reveal" ? "animate-letterbox-top" : ""
        }`}
      />
      <div
        className={`absolute bottom-0 inset-x-0 h-[14vh] bg-[#0A0A0A] border-t border-[#2A3136] ${
          stage === "reveal" ? "animate-letterbox-bottom" : ""
        }`}
      />

      {/* Skip control (sharp square button, WCAG contrast) */}
      <button
        type="button"
        onClick={() => {
          setStage("done");
          onComplete();
        }}
        className="absolute bottom-5 right-5 z-10 px-3 py-1.5 bg-[#0A0A0A] text-[#FFF4E0] hover:bg-[#FFD60A] hover:text-[#0A0A0A] border-2 border-[#FFF4E0] font-mono-num text-xs font-bold uppercase cursor-pointer"
      >
        Skip intro
      </button>
    </div>
  );
}
