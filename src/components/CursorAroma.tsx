"use client";

import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  life: number;
  maxLife: number;
  kind: "smoke" | "spark";
  color: string;
  rot: number;
  vrot: number;
}

interface CursorAromaProps {
  enabled?: boolean;
  showPizzaPointer?: boolean;
}

/**
 * 2027-coded global food aroma cursor trail:
 * - Rich translucent curling smoke/steam puffs drift upward like fresh hot food aroma
 * - Playful spice sparks burst on quick mouse moves
 * - Larger, unmistakable comic pizza-slice buddy follows & tilts smoothly with velocity
 * Automatically disabled on touch devices and prefers-reduced-motion.
 */
export default function CursorAroma({
  enabled = true,
  showPizzaPointer = true,
}: CursorAromaProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pizzaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const particles: Particle[] = [];
    let pointerX = -200;
    let pointerY = -200;
    let smoothX = -200;
    let smoothY = -200;
    let prevX = -200;
    let prevY = -200;
    let lastSpawn = 0;
    let pointerVisible = false;
    let rafId = 0;

    const sparkColors = ["#FF6500", "#FFC521", "#FE1701", "#5AC52F"];

    const spawnAroma = (x: number, y: number, speed: number) => {
      if (particles.length > 95) particles.shift();

      // Main aromatic steam puff — warm ivory/amber smoke rising upward
      particles.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 0.55,
        vy: -1.1 - Math.random() * 1.0,
        r: 13 + Math.random() * 14,
        alpha: 0.58,
        life: 0,
        maxLife: 52 + Math.random() * 32,
        kind: "smoke",
        color: Math.random() > 0.35 ? "255,250,240" : "255,214,150",
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.035,
      });

      // Playful chilli/spice flecks popping as you glide around
      if (speed > 8 && Math.random() > 0.35) {
        particles.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * 2.5,
          vy: -1.6 - Math.random() * 1.8,
          r: 3 + Math.random() * 3,
          alpha: 0.95,
          life: 0,
          maxLife: 28 + Math.random() * 16,
          kind: "spark",
          color: sparkColors[Math.floor(Math.random() * sparkColors.length)],
          rot: 0,
          vrot: 0.16,
        });
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointerVisible = true;
      pointerX = e.clientX;
      pointerY = e.clientY;
      const dx = pointerX - prevX;
      const dy = pointerY - prevY;
      const speed = Math.hypot(dx, dy);
      prevX = pointerX;
      prevY = pointerY;

      const now = performance.now();
      if (now - lastSpawn > (speed > 14 ? 16 : 30)) {
        lastSpawn = now;
        spawnAroma(pointerX, pointerY, speed);
      }
    };

    const onLeave = () => {
      pointerVisible = false;
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      if (document.hidden) return;

      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 1;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        const t = p.life / p.maxLife;
        p.x += p.vx + Math.sin(p.life * 0.13 + p.rot) * (p.kind === "smoke" ? 0.55 : 0.12);
        p.y += p.vy;
        p.rot += p.vrot;

        if (p.kind === "smoke") {
          const rad = p.r * (0.9 + t * 1.65);
          const a = p.alpha * (1 - t) * (1 - t * 0.25);
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
          grad.addColorStop(0, `rgba(${p.color}, ${a.toFixed(3)})`);
          grad.addColorStop(0.5, `rgba(${p.color}, ${(a * 0.52).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${p.color}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha * (1 - t));
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.strokeStyle = "#11110F";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(0, 0, p.r * (1 - t * 0.35), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // Smoothly move the comic pizza slice cursor buddy
      if (showPizzaPointer && pizzaRef.current) {
        if (!pointerVisible) {
          pizzaRef.current.style.opacity = "0";
        } else {
          if (smoothX < -100) {
            smoothX = pointerX;
            smoothY = pointerY;
          }
          const vx = (pointerX - smoothX) * 0.28;
          const vy = (pointerY - smoothY) * 0.28;
          smoothX += vx;
          smoothY += vy;
          const tilt = Math.max(-32, Math.min(32, vx * 1.6 - 10));
          pizzaRef.current.style.opacity = "1";
          pizzaRef.current.style.transform = `translate3d(${smoothX + 12}px, ${smoothY + 10}px, 0) rotate(${tilt}deg)`;
        }
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [enabled, showPizzaPointer]);

  if (!enabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[9990] overflow-hidden" aria-hidden="true">
      <canvas ref={canvasRef} className="w-full h-full block" />
      {showPizzaPointer && (
        <div
          ref={pizzaRef}
          className="fixed top-0 left-0 opacity-0 will-change-transform transition-opacity duration-150"
        >
          <div className="animate-pizza-wobble">
            <svg
              viewBox="0 0 56 56"
              className="w-11 h-11 drop-shadow-[3px_4px_0_rgba(17,17,15,0.45)]"
              fill="none"
            >
              {/* Golden cheesy slice */}
              <path
                d="M8 18 C20 6 38 6 48 18 L28 50 Z"
                fill="#FFC521"
                stroke="#11110F"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              {/* Melty drip on side */}
              <path d="M18 33 Q14 40 20 42 Q23 39 24 34" fill="#FFE55C" stroke="#11110F" strokeWidth="2.2" />
              {/* Toasted crust */}
              <path
                d="M7 18 C19 5 39 5 49 18 L45 24 C36 15 21 15 11 24 Z"
                fill="#FF6500"
                stroke="#11110F"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              {/* Pepperoni slices */}
              <circle cx="24" cy="25" r="4" fill="#FE1701" stroke="#11110F" strokeWidth="1.8" />
              <circle cx="34" cy="27" r="3.8" fill="#FE1701" stroke="#11110F" strokeWidth="1.8" />
              <circle cx="28" cy="37" r="3.6" fill="#FE1701" stroke="#11110F" strokeWidth="1.8" />
              {/* Fresh basil */}
              <circle cx="20" cy="30" r="2" fill="#5AC52F" stroke="#11110F" strokeWidth="1.2" />
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}
