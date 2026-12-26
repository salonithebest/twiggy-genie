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
    setAllergens((prev) =>
      prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]
    );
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
        setErr(data.error || "Could not update profile");
        return;
      }
      onSaved(data.user);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-[#141714] rounded-[28px] border-2 border-[#2C342C] chunky-card p-6 text-[#FFF7E6]">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#00C853]" />
            <h2 className="font-display text-xl font-extrabold">Your Taste Profile</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#222822] cursor-pointer text-[#9AA89D]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {err && (
          <div className="mb-3 px-3 py-2 rounded-xl bg-red-500/15 text-red-300 text-xs font-bold">{err}</div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-bold text-[#C8D4CA]">Name</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-xl border-2 border-[#2A312A] bg-[#0B0D0B] text-sm text-[#FFF7E6] focus:outline-none focus:border-[#FFC900]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-[#C8D4CA]">City</span>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-xl border-2 border-[#2A312A] bg-[#0B0D0B] text-sm text-[#FFF7E6] focus:outline-none focus:border-[#FFC900]"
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
            <span className="text-xs font-bold text-[#C8D4CA]">Delivery Address</span>
            <input
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl border-2 border-[#2A312A] bg-[#0B0D0B] text-sm text-[#FFF7E6] focus:outline-none focus:border-[#FFC900]"
            />
          </label>

          <label className="block">
            <span className="text-xs font-bold text-[#C8D4CA]">Default Budget (₹)</span>
            <input
              type="number"
              min={50}
              max={50000}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 rounded-xl border-2 border-[#2A312A] bg-[#0B0D0B] text-sm text-[#FFF7E6] focus:outline-none focus:border-[#FFC900]"
            />
          </label>

          <div>
            <span className="text-xs font-bold text-[#C8D4CA] block mb-1.5">Diet</span>
            <div className="flex flex-wrap gap-2">
              {ALL_DIETS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDiet(d)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-black capitalize border-2 cursor-pointer ${
                    diet === d
                      ? "bg-[#00C853] text-[#0B0D0B] border-[#0B0D0B]"
                      : "bg-[#0B0D0B] border-[#2A312A] text-[#C8D4CA]"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="text-xs font-bold text-[#C8D4CA] block mb-1.5">Allergens to skip</span>
            <div className="flex flex-wrap gap-2">
              {ALL_ALLERGENS.map((a) => {
                const active = allergens.includes(a);
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => toggleAllergen(a)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-black border-2 cursor-pointer ${
                      active
                        ? "bg-[#FF5E1A] text-[#0B0D0B] border-[#0B0D0B]"
                        : "bg-[#0B0D0B] border-[#2A312A] text-[#C8D4CA]"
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
              className="px-4 py-2 rounded-xl border-2 border-[#2A312A] text-xs font-bold text-[#C8D4CA] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#FFC900] text-[#0B0D0B] border-2 border-[#0B0D0B] text-xs font-black inline-flex items-center gap-1.5 chunky-btn cursor-pointer"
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
