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
 * - Soft translucent curling smoke/steam puffs drift upward as you move the cursor
 * - Tiny warm spice sparks burst on quick flicks
 * - Playful comic pizza slice smoothly follows cursor with velocity tilt
 * Automatically disables on touch screens and prefers-reduced-motion.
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
      if (particles.length > 72) particles.shift();

      // Main wispy food-aroma smoke puff
      particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 0.45,
        vy: -0.9 - Math.random() * 0.85,
        r: 9 + Math.random() * 11,
        alpha: 0.44,
        life: 0,
        maxLife: 48 + Math.random() * 28,
        kind: "smoke",
        color: Math.random() > 0.4 ? "255,248,232" : "255,214,165",
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.03,
      });

      // Occasional warm spice fleck when cursor zips fast
      if (speed > 14 && Math.random() > 0.45) {
        particles.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 2.2,
          vy: -1.4 - Math.random() * 1.6,
          r: 2.5 + Math.random() * 2.5,
          alpha: 0.9,
          life: 0,
          maxLife: 24 + Math.random() * 16,
          kind: "spark",
          color: sparkColors[Math.floor(Math.random() * sparkColors.length)],
          rot: 0,
          vrot: 0.14,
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
      if (now - lastSpawn > (speed > 18 ? 20 : 38)) {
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
        p.x += p.vx + Math.sin(p.life * 0.12 + p.rot) * (p.kind === "smoke" ? 0.38 : 0.1);
        p.y += p.vy;
        p.rot += p.vrot;

        if (p.kind === "smoke") {
          const rad = p.r * (0.9 + t * 1.45);
          const a = p.alpha * (1 - t) * (1 - t * 0.3);
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
          grad.addColorStop(0, `rgba(${p.color}, ${a.toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(${p.color}, ${(a * 0.42).toFixed(3)})`);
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
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(0, 0, p.r * (1 - t * 0.4), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // Smoothly follow cursor with floating mini pizza slice buddy
      if (showPizzaPointer && pizzaRef.current) {
        if (!pointerVisible) {
          pizzaRef.current.style.opacity = "0";
        } else {
          if (smoothX < -100) {
            smoothX = pointerX;
            smoothY = pointerY;
          }
          const vx = (pointerX - smoothX) * 0.24;
          const vy = (pointerY - smoothY) * 0.24;
          smoothX += vx;
          smoothY += vy;
          const tilt = Math.max(-28, Math.min(28, vx * 1.45 - 12));
          pizzaRef.current.style.opacity = "1";
          pizzaRef.current.style.transform = `translate3d(${smoothX + 14}px, ${smoothY + 14}px, 0) rotate(${tilt}deg)`;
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
          className="fixed top-0 left-0 opacity-0 will-change-transform transition-opacity duration-200"
          style={{ marginLeft: 0, marginTop: 0 }}
        >
          {/* Hand-inked comic pizza slice following cursor */}
          <svg
            viewBox="0 0 48 48"
            className="w-9 h-9 drop-shadow-[2px_3px_0_rgba(17,17,15,0.4)]"
            fill="none"
          >
            {/* Golden crust */}
            <path
              d="M8 15 C18 6 32 6 42 15 L25 42 Z"
              fill="#FFC521"
              stroke="#11110F"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d="M7 15 C17 5 33 5 43 15 L39 20 C31 13 19 13 11 20 Z"
              fill="#FF8A2B"
              stroke="#11110F"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Pepperoni slices */}
            <circle cx="22" cy="21" r="3.4" fill="#FE1701" stroke="#11110F" strokeWidth="1.5" />
            <circle cx="30" cy="23" r="3.2" fill="#FE1701" stroke="#11110F" strokeWidth="1.5" />
            <circle cx="25" cy="30" r="3.1" fill="#FE1701" stroke="#11110F" strokeWidth="1.5" />
            {/* Basil speck */}
            <circle cx="19" cy="27" r="1.7" fill="#5AC52F" stroke="#11110F" strokeWidth="1" />
          </svg>
        </div>
      )}
    </div>
  );
}
