"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { AromaWisps, PepChilliGreen, PepChilliRed, PepSpark } from "./PepIngredients";

interface ColdOpenProps {
  onComplete: () => void;
}

/**
 * Playful Pep Pals Cold Open with:
 * - Bold 3 → 2 → 1 → YUM! countdown with crisp Web Audio API sound effects
 * - Comic foodie eating a sizzling pizza slice
 * - Dramatic zoom STRAIGHT into his open mouth to burst open the whole landing page!
 */
export default function ColdOpen({ onComplete }: ColdOpenProps) {
  const [count, setCount] = useState<3 | 2 | 1 | 0>(3);
  const [phase, setPhase] = useState<"bite" | "chomp" | "zoom">("bite");
  const [soundOn, setSoundOn] = useState(true);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playTone = useCallback(
    (freq: number, dur = 0.14, type: OscillatorType = "triangle", vol = 0.14) => {
      if (!soundOn || typeof window === "undefined") return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") void ctx.resume();

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(vol, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + dur);
      } catch {
        // Ignore browser autoplay restrictions silently
      }
    },
    [soundOn]
  );

  const playChompChord = useCallback(() => {
    playTone(523.25, 0.22, "triangle", 0.14);
    setTimeout(() => playTone(659.25, 0.25, "triangle", 0.12), 55);
    setTimeout(() => playTone(783.99, 0.3, "sine", 0.14), 110);
  }, [playTone]);

  const playZoomWhoosh = useCallback(() => {
    if (!soundOn || typeof window === "undefined") return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") void ctx.resume();

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(180, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(980, ctx.currentTime + 0.55);
      gain.gain.setValueAtTime(0.11, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.68);
    } catch {
      // Ignore autoplay errors
    }
  }, [soundOn]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const alreadySeen =
      typeof window !== "undefined" && sessionStorage.getItem("twiggy_intro_seen") === "1";

    if (prefersReduced || alreadySeen) {
      const t = setTimeout(onComplete, 80);
      return () => clearTimeout(t);
    }

    try {
      sessionStorage.setItem("twiggy_intro_seen", "1");
    } catch {
      // ignore
    }

    // Punchy 2.1s countdown synced with crunch & zoom!
    playTone(440, 0.12, "triangle", 0.13);

    const t2 = setTimeout(() => {
      setCount(2);
      playTone(554.37, 0.12, "triangle", 0.14);
    }, 450);

    const t1 = setTimeout(() => {
      setCount(1);
      playTone(659.25, 0.14, "triangle", 0.15);
    }, 900);

    const tChomp = setTimeout(() => {
      setCount(0);
      setPhase("chomp");
      playChompChord();
    }, 1300);

    const tZoom = setTimeout(() => {
      setPhase("zoom");
      playZoomWhoosh();
    }, 1680);

    const tDone = setTimeout(onComplete, 2300);

    return () => {
      clearTimeout(t2);
      clearTimeout(t1);
      clearTimeout(tChomp);
      clearTimeout(tZoom);
      clearTimeout(tDone);
    };
  }, [onComplete, playTone, playChompChord, playZoomWhoosh]);

  const unlockAudio = () => {
    if (audioCtxRef.current && audioCtxRef.current.state === "suspended") {
      void audioCtxRef.current.resume();
    } else if (!audioCtxRef.current && soundOn) {
      playTone(523, 0.08, "sine", 0.08);
    }
  };

  return (
    <div
      onClick={unlockAudio}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden transition-colors duration-500 ${
        phase === "zoom" ? "bg-[#FF6500]/10 pointer-events-none" : "bg-[#FF6500]"
      }`}
      role="dialog"
      aria-label="Twiggy opening countdown animation"
    >
      {/* Top branding + Sound Toggle + Skip */}
      {phase !== "zoom" && (
        <div className="absolute top-6 inset-x-5 sm:inset-x-8 flex items-center justify-between gap-2 z-30">
          <span className="font-display text-2xl sm:text-3xl tracking-tight text-[#11110F]">
            TWIGGY<span className="text-[#FFFAF0]">™</span>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSoundOn((s) => !s);
              }}
              aria-label={soundOn ? "Mute countdown sound" : "Unmute countdown sound"}
              className="pal-btn px-3 py-1.5 rounded-full bg-[#FFC521] text-[#11110F] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{soundOn ? "Sound ON" : "Muted"}</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onComplete();
              }}
              className="pal-btn px-4 py-1.5 rounded-full bg-[#FFFAF0] text-[#11110F] text-xs font-extrabold uppercase cursor-pointer hover:bg-[#FFC521]"
            >
              Skip intro ↗
            </button>
          </div>
        </div>
      )}

      {/* Bouncing Chillies & Sparkles */}
      {phase !== "zoom" && (
        <>
          <div className="pointer-events-none absolute top-24 left-6 sm:left-20 animate-chilli-jump">
            <PepChilliRed className="w-16 h-16 sm:w-20 sm:h-20" style={{ "--rest-rot": "-22deg" } as React.CSSProperties} />
          </div>
          <div className="pointer-events-none absolute top-32 right-6 sm:right-20 animate-chilli-jump-alt">
            <PepChilliGreen className="w-14 h-14 sm:w-18 sm:h-18" style={{ "--rest-rot": "20deg" } as React.CSSProperties} />
          </div>
          <div className="pointer-events-none absolute bottom-24 left-12 animate-spark-pop">
            <PepSpark className="w-10 h-10" color="#FFC521" />
          </div>
          <div className="pointer-events-none absolute bottom-20 right-14 animate-spark-pop">
            <PepSpark className="w-9 h-9" color="#FFFAF0" />
          </div>
        </>
      )}

      {/* Bold 3 -> 2 -> 1 Countdown Stamp */}
      {phase !== "zoom" && (
        <div
          key={count}
          className="animate-chomp-pop mb-1 px-6 py-1.5 rounded-full bg-[#11110F] border-[3px] border-[#FFFAF0] shadow-[4px_4px_0_rgba(17,17,15,0.4)] z-30"
        >
          <span className="font-display text-3xl sm:text-4xl text-[#FFC521] tracking-wider">
            {count > 0 ? count : "EAT!"}
          </span>
        </div>
      )}

      {/* Camera Zoom Wrapper anchored EXACTLY at the character's open mouth! */}
      <div
        className={`relative flex flex-col items-center justify-center ${
          phase === "zoom" ? "animate-mouth-zoom" : ""
        }`}
      >
        {phase !== "zoom" && <AromaWisps className="-mb-6 relative z-20" />}

        <svg
          viewBox="0 0 360 360"
          className="w-[270px] h-[270px] sm:w-[340px] sm:h-[340px] drop-shadow-[0_14px_0_rgba(17,17,15,0.22)]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="180" cy="180" r="142" fill="#FFC521" stroke="#11110F" strokeWidth="7" />

          <path
            d="M84 328 C92 276 128 258 180 258 C232 258 268 276 276 328"
            fill="#5AC52F"
            stroke="#11110F"
            strokeWidth="7"
            strokeLinecap="round"
          />

          <circle cx="94" cy="182" r="21" fill="#F6B88D" stroke="#11110F" strokeWidth="6" />
          <circle cx="266" cy="182" r="21" fill="#F6B88D" stroke="#11110F" strokeWidth="6" />

          <ellipse cx="180" cy="176" rx="88" ry="96" fill="#FFCA9E" stroke="#11110F" strokeWidth="7" />

          <path
            d="M94 148 C90 98 124 62 178 60 C216 58 248 74 264 114 C274 108 282 118 274 132 C270 140 264 146 260 150 C244 114 218 104 182 108 C142 112 118 122 94 148 Z"
            fill="#11110F"
          />
          <path d="M148 72 L162 46 L176 68" fill="#11110F" />
          <path d="M180 68 L202 42 L208 72" fill="#11110F" />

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

          <ellipse cx="122" cy="184" rx="14" ry="8" fill="#FE1701" opacity="0.28" />
          <ellipse cx="238" cy="184" rx="14" ry="8" fill="#FE1701" opacity="0.28" />
          <path d="M174 176 Q180 186 188 178" stroke="#11110F" strokeWidth="4.5" strokeLinecap="round" />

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
            {phase !== "zoom" && (
              <>
                <rect x="148" y="185" width="64" height="14" rx="6" fill="#FFFAF0" stroke="#11110F" strokeWidth="3.5" />
                <ellipse cx="180" cy="236" rx="26" ry="13" fill="#FE1701" />
              </>
            )}
          </g>

          {phase === "bite" && (
            <g className="animate-pizza-to-mouth">
              <path
                d="M150 188 L234 156 L220 242 Z"
                fill="#FFC521"
                stroke="#11110F"
                strokeWidth="5.5"
                strokeLinejoin="round"
              />
              <path
                d="M234 156 Q244 198 220 242 L206 234 Q224 198 218 164 Z"
                fill="#FF6500"
                stroke="#11110F"
                strokeWidth="5"
                strokeLinejoin="round"
              />
              <path d="M168 194 Q174 218 182 204 Q190 226 198 202" fill="#FFE55C" stroke="#11110F" strokeWidth="3" />
              <circle cx="198" cy="186" r="7" fill="#FE1701" stroke="#11110F" strokeWidth="3" />
              <circle cx="204" cy="212" r="6.5" fill="#FE1701" stroke="#11110F" strokeWidth="3" />
              <circle cx="182" cy="196" r="5" fill="#FE1701" stroke="#11110F" strokeWidth="2.5" />
              <circle cx="192" cy="208" r="3.5" fill="#5AC52F" stroke="#11110F" strokeWidth="2" />
            </g>
          )}
        </svg>

        {phase === "chomp" && (
          <div className="animate-chomp-pop absolute -top-2 -right-4 sm:-right-12 px-5 py-2 rounded-full bg-[#FFFAF0] comic-heavy comic-shadow -rotate-6 z-30">
            <span className="font-display text-2xl sm:text-3xl text-[#FE1701] uppercase">
              YUM!
            </span>
          </div>
        )}
      </div>

      {phase !== "zoom" && (
        <p className="mt-3 font-hand text-2xl sm:text-3xl font-bold text-[#FFFAF0] drop-shadow-[2px_3px_0_#11110F] text-center">
          {phase === "bite" ? "Tap anywhere for crunch sound!" : "Mmm! Diving straight in..."}
        </p>
      )}
    </div>
  );
}
