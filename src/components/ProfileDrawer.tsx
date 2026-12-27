"use client";

import { useState } from "react";
import { Loader2, ShieldCheck, X } from "lucide-react";
import { ALL_ALLERGENS, ALL_DIETS, CITIES, type Diet, type PublicUser } from "@/lib/types";

interface ProfileDrawerProps {
  user: PublicUser;
  onClose: () => void;
  onSaved: (user: PublicUser) => void;
}

export default function ProfileDrawer({ user, onClose, onSaved }: ProfileDrawerProps) {
  const [name, setName] = useState(user.name);
  const [city, setCity] = useState(user.city);
  const [address, setAddress] = useState(user.address);
  const [diet, setDiet] = useState<Diet>(user.diet);
  const [allergens, setAllergens] = useState<string[]>(user.allergens);
  const [budget, setBudget] = useState(user.default_budget);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const toggleAllergen = (a: string) => {
    setAllergens((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));
  };

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          city,
          address,
          diet,
          allergens,
          default_budget: Number(budget) || 500,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Could not update profile.");
        return;
      }
      onSaved(data.user);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-label="Edit taste and safety profile"
        className="w-full max-w-lg rounded-3xl bg-[#171513] border border-white/10 shadow-2xl p-6 text-[#FFF7EA]"
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#22D36B]/15 text-[#22D36B] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl leading-none">Your Profile</h2>
              <p className="text-xs text-[#C9BFA9] mt-0.5">Diet, allergens &amp; default budget</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="p-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-[#C9BFA9] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {err && (
          <div className="mb-3 px-3.5 py-2.5 rounded-2xl bg-[#2C1412] border border-[#FF5722]/40 text-[#FFD6CC] text-xs font-semibold">
            {err}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-semibold text-[#C9BFA9]">Name</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full px-3.5 py-2.5 rounded-2xl border border-white/10 bg-[#0F0E0C] text-sm text-[#FFF7EA] focus:border-[#FFD13B]/60"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#C9BFA9]">City</span>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1 w-full px-3.5 py-2.5 rounded-2xl border border-white/10 bg-[#0F0E0C] text-sm text-[#FFF7EA] focus:border-[#FFD13B]/60"
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-semibold text-[#C9BFA9]">Delivery address</span>
            <input
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1 w-full px-3.5 py-2.5 rounded-2xl border border-white/10 bg-[#0F0E0C] text-sm text-[#FFF7EA] focus:border-[#FFD13B]/60"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-[#C9BFA9]">Default budget (₹)</span>
            <input
              type="number"
              min={50}
              max={50000}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="mt-1 w-full px-3.5 py-2.5 rounded-2xl border border-white/10 bg-[#0F0E0C] font-mono-num text-sm text-[#FFF7EA] focus:border-[#FFD13B]/60"
            />
          </label>

          <div>
            <span className="text-xs font-semibold text-[#C9BFA9] block mb-2">Diet</span>
            <div className="flex flex-wrap gap-2">
              {ALL_DIETS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDiet(d)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold capitalize border transition cursor-pointer ${
                    diet === d
                      ? "bg-[#22D36B] text-[#0D0C0B] border-[#22D36B]"
                      : "bg-white/[0.05] border-white/10 text-[#C9BFA9]"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="text-xs font-semibold text-[#C9BFA9] block mb-2">
              Allergens to block
            </span>
            <div className="flex flex-wrap gap-2">
              {ALL_ALLERGENS.map((a) => {
                const active = allergens.includes(a);
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => toggleAllergen(a)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                      active
                        ? "bg-[#FF5722] text-white border-[#FF5722]"
                        : "bg-white/[0.05] border-white/10 text-[#C9BFA9]"
                    }`}
                  >
                    {a.replace("_", " ")}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white/[0.06] text-xs font-semibold text-[#C9BFA9] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#FFD13B] text-[#0D0C0B] text-xs font-bold inline-flex items-center gap-1.5 shadow-md cursor-pointer"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Save profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
