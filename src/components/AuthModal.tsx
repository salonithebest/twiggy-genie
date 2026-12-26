"use client";

import { useState } from "react";
import { ArrowRight, Flame, Loader2, ShieldCheck, Sparkles } from "lucide-react";
import { ALL_ALLERGENS, ALL_DIETS, CITIES, type Diet, type PublicUser } from "@/lib/types";
import AnimatedBurger from "./AnimatedBurger";
import FoodMarquee from "./FoodMarquee";

interface AuthModalProps {
  onAuthenticated: (user: PublicUser) => void;
}

const DEMO_PROFILES = [
  {
    label: "Veg · No Peanut",
    desc: "Bengaluru · ₹400",
    diet: "veg" as Diet,
    allergens: ["peanut"],
    city: "Bengaluru",
    budget: 400,
    name: "Aarav (Demo)",
    img: "/images/south-indian.jpg",
  },
  {
    label: "Jain · No Gluten",
    desc: "Mumbai · ₹500",
    diet: "jain" as Diet,
    allergens: ["gluten"],
    city: "Mumbai",
    budget: 500,
    name: "Diya (Demo)",
    img: "/images/healthy.jpg",
  },
  {
    label: "Non-Veg · No Shellfish",
    desc: "Chennai · ₹600",
    diet: "nonveg" as Diet,
    allergens: ["shellfish"],
    city: "Chennai",
    budget: 600,
    name: "Karthik (Demo)",
    img: "/images/chinese.jpg",
  },
];

export default function AuthModal({ onAuthenticated }: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "register">("register");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [city, setCity] = useState("Bengaluru");
  const [address, setAddress] = useState("");
  const [diet, setDiet] = useState<Diet>("veg");
  const [allergens, setAllergens] = useState<string[]>([]);
  const [budget, setBudget] = useState(500);

  const toggleAllergen = (a: string) => {
    setAllergens((prev) =>
      prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]
    );
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : {
              name,
              email,
              password,
              city,
              address: address.trim() || undefined,
              diet,
              allergens,
              default_budget: Number(budget) || 500,
            };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong");
        return;
      }
      onAuthenticated(data.user);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoProfile(p: (typeof DEMO_PROFILES)[number]) {
    setLoading(true);
    setError(null);
    try {
      const rand = Math.random().toString(36).slice(2, 7);
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: p.name,
          email: `demo-${p.diet}-${rand}@twiggy.local`,
          password: `TwiggyDemo#${rand}`,
          city: p.city,
          diet: p.diet,
          allergens: p.allergens,
          default_budget: p.budget,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to launch demo");
        return;
      }
      onAuthenticated(data.user);
    } catch {
      setError("Network error launching demo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0B0D0B] text-[#FFF7E6] flex flex-col justify-between overflow-x-hidden relative">
      {/* Subtle dark ambient radial glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-20 w-[520px] h-[520px] rounded-full bg-[#FF5E1A]/15 blur-[130px]" />
        <div className="absolute top-1/3 right-0 w-[480px] h-[480px] rounded-full bg-[#FFC900]/12 blur-[140px]" />
        <div className="absolute bottom-0 left-1/3 w-[440px] h-[440px] rounded-full bg-[#00C853]/12 blur-[140px]" />
      </div>

      {/* Top bold navbar */}
      <header className="relative z-10 w-full px-6 py-4 flex items-center justify-between max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#FFC900] border-2 border-[#0B0D0B] chunky-btn flex items-center justify-center text-2xl">
            🍔
          </div>
          <div>
            <div className="font-display text-2xl font-extrabold tracking-tight leading-none">
              twiggy<span className="text-[#FFC900]">.</span>
            </div>
            <p className="text-[10px] text-[#A3B0A6] font-bold uppercase tracking-widest mt-0.5">
              Hot · Fresh · 6 Cities
            </p>
          </div>
        </div>
        <div className="hidden sm:inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#181C18] border-2 border-[#2A312A] text-xs font-extrabold text-[#FFC900]">
          <Sparkles className="w-3.5 h-3.5" />
          120+ Kitchens · 3,000+ Dishes
        </div>
      </header>

      {/* Main chunky hero + dark signup card */}
      <main className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 grid lg:grid-cols-12 gap-8 items-center flex-1">
        {/* Left: Massive typography + Layer-by-layer Assembling Cheesy Burger */}
        <div className="lg:col-span-6 space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FF5E1A] text-[#0B0D0B] text-xs font-black border-2 border-[#0B0D0B] chunky-btn">
            <Flame className="w-3.5 h-3.5" /> HOT DROP · ORDER IN 10 SECONDS
          </div>

          <h1 className="font-display text-5xl sm:text-7xl font-extrabold tracking-tight leading-[0.94]">
            BIG
            <span className="text-[#FFC900]">.</span>
            <br />
            <span className="text-[#FFC900]">CHEESY.</span>
            <br />
            DELIVERED<span className="text-[#00C853]">.</span>
          </h1>

          {/* Centerpiece animated self-building cheesy burger */}
          <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
            <div className="animate-burger-bounce">
              <AnimatedBurger size="lg" interactive showCaption />
            </div>
            <div className="space-y-2.5 max-w-xs">
              <p className="text-sm text-[#D6DFD8] leading-relaxed font-medium">
                Just say what you&apos;re craving —{" "}
                <span className="text-[#FFC900] font-bold">
                  &ldquo;spicy veg under ₹300, no peanuts&rdquo;
                </span>{" "}
                — in English, Hinglish, or voice.
              </p>
              <div className="flex flex-wrap gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-[#181C18] border border-[#2C342C] text-[11px] font-bold text-[#00C853]">
                  ✓ Allergy-Safe
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#181C18] border border-[#2C342C] text-[11px] font-bold text-[#FFC900]">
                  ⚡ Under 30 mins
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#181C18] border border-[#2C342C] text-[11px] font-bold text-[#FF5E1A]">
                  🎤 Voice Ready
                </span>
              </div>
            </div>
          </div>

          {/* Instant 1-click tasting profiles */}
          <div className="pt-1">
            <p className="text-[11px] uppercase tracking-widest text-[#8E9B91] font-black mb-2.5">
              Jump straight in with a demo profile
            </p>
            <div className="grid sm:grid-cols-3 gap-2.5">
              {DEMO_PROFILES.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoProfile(p)}
                  className="group flex items-center gap-2.5 p-2 rounded-2xl bg-[#161A16] hover:bg-[#FFC900] border-2 border-[#2A312A] hover:border-[#0B0D0B] chunky-btn text-left cursor-pointer disabled:opacity-50"
                >
                  <img
                    src={p.img}
                    alt={p.label}
                    className="w-10 h-10 rounded-xl object-cover shrink-0 border border-black/30"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-black text-[#FFF7E6] group-hover:text-[#0B0D0B] truncate">
                      {p.label}
                    </div>
                    <div className="text-[10px] text-[#FFC900] group-hover:text-[#0B0D0B]/75 font-bold truncate">
                      {p.desc}
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[#FFC900] group-hover:text-[#0B0D0B] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Chunky dark Auth card */}
        <div className="lg:col-span-6 bg-[#141714] rounded-[32px] p-6 sm:p-8 border-2 border-[#2B332B] chunky-card">
          <div className="flex items-center gap-2 p-1 rounded-2xl bg-[#0B0D0B] border border-[#2A312A] w-fit mb-5">
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                mode === "register"
                  ? "bg-[#FFC900] text-[#0B0D0B]"
                  : "text-[#9AA89D] hover:text-[#FFF7E6]"
              }`}
            >
              Sign Up
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                mode === "login"
                  ? "bg-[#FFC900] text-[#0B0D0B]"
                  : "text-[#9AA89D] hover:text-[#FFF7E6]"
              }`}
            >
              Log In
            </button>
          </div>

          <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#FFF7E6]">
            {mode === "register" ? "Set your taste & safety profile" : "Welcome back! Hungry?"}
          </h2>
          <p className="text-xs text-[#9AA89D] mt-1 mb-5 flex items-center gap-1.5 font-medium">
            <ShieldCheck className="w-4 h-4 text-[#00C853]" />
            We automatically keep every unsafe allergen & non-diet dish off your plate.
          </p>

          {error && (
            <div className="mb-4 px-3.5 py-2.5 rounded-2xl bg-red-500/15 border-2 border-red-500/40 text-red-300 text-xs font-bold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "register" && (
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-extrabold text-[#D6DFD8]">Full name</span>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Saloni Singh"
                    className="mt-1 w-full px-3.5 py-2.5 rounded-xl border-2 border-[#2A312A] bg-[#0B0D0B] text-sm text-[#FFF7E6] placeholder:text-[#5F6C62] focus:outline-none focus:border-[#FFC900]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-extrabold text-[#D6DFD8]">City</span>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="mt-1 w-full px-3.5 py-2.5 rounded-xl border-2 border-[#2A312A] bg-[#0B0D0B] text-sm text-[#FFF7E6] focus:outline-none focus:border-[#FFC900]"
                  >
                    {CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-extrabold text-[#D6DFD8]">Email</span>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border-2 border-[#2A312A] bg-[#0B0D0B] text-sm text-[#FFF7E6] placeholder:text-[#5F6C62] focus:outline-none focus:border-[#FFC900]"
                />
              </label>
              <label className="block">
                <span className="text-xs font-extrabold text-[#D6DFD8]">Password</span>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border-2 border-[#2A312A] bg-[#0B0D0B] text-sm text-[#FFF7E6] placeholder:text-[#5F6C62] focus:outline-none focus:border-[#FFC900]"
                />
              </label>
            </div>

            {mode === "register" && (
              <>
                <div className="grid sm:grid-cols-3 gap-3">
                  <label className="block sm:col-span-2">
                    <span className="text-xs font-extrabold text-[#D6DFD8]">
                      Delivery address <span className="text-[#6E7C71] font-normal">(optional)</span>
                    </span>
                    <input
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Flat / Street / Area"
                      className="mt-1 w-full px-3.5 py-2.5 rounded-xl border-2 border-[#2A312A] bg-[#0B0D0B] text-sm text-[#FFF7E6] placeholder:text-[#5F6C62] focus:outline-none focus:border-[#FFC900]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-extrabold text-[#D6DFD8]">Budget (₹)</span>
                    <input
                      type="number"
                      min={50}
                      max={50000}
                      value={budget}
                      onChange={(e) => setBudget(Number(e.target.value))}
                      className="mt-1 w-full px-3.5 py-2.5 rounded-xl border-2 border-[#2A312A] bg-[#0B0D0B] text-sm text-[#FFF7E6] focus:outline-none focus:border-[#FFC900]"
                    />
                  </label>
                </div>

                <div>
                  <span className="text-xs font-extrabold text-[#D6DFD8] block mb-1.5">Diet</span>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_DIETS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDiet(d)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-black capitalize border-2 transition cursor-pointer ${
                          diet === d
                            ? "bg-[#00C853] text-[#0B0D0B] border-[#0B0D0B]"
                            : "bg-[#0B0D0B] text-[#B8C4BB] border-[#2A312A] hover:border-[#00C853]"
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-xs font-extrabold text-[#D6DFD8] block mb-1.5">
                    Allergens to skip
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_ALLERGENS.map((a) => {
                      const active = allergens.includes(a);
                      return (
                        <button
                          key={a}
                          type="button"
                          onClick={() => toggleAllergen(a)}
                          className={`px-3 py-1.5 rounded-full text-xs font-black border-2 transition cursor-pointer ${
                            active
                              ? "bg-[#FF5E1A] text-[#0B0D0B] border-[#0B0D0B]"
                              : "bg-[#0B0D0B] text-[#B8C4BB] border-[#2A312A] hover:border-[#FF5E1A]"
                          }`}
                        >
                          {a.replace("_", " ")}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-[#FFC900] hover:bg-[#FFD83B] text-[#0B0D0B] font-display font-extrabold text-base border-2 border-[#0B0D0B] chunky-btn flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === "register" ? "Let’s Eat 🔥" : "Sign In"}
            </button>
          </form>
        </div>
      </main>

      {/* Dual continuous yummy food ribbons */}
      <section className="relative z-10 w-full py-4 space-y-2.5 bg-[#070907] border-t-2 border-[#1E241E]">
        <FoodMarquee variant="hero" />
        <FoodMarquee variant="hero" reverse />
      </section>
    </div>
  );
}
