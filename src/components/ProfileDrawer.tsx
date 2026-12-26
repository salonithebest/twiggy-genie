"use client";

import { useState } from "react";
import { Loader2, X } from "lucide-react";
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
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-label="Edit taste and safety profile"
        className="w-full max-w-lg bg-[#12171A] border-2 border-[#FFD60A] shadow-hard-yellow p-6 text-[#FFF4E0]"
      >
        <div className="flex items-center justify-between mb-4 border-b-2 border-[#2A3136] pb-3">
          <div>
            <span className="font-mono-num text-[10px] uppercase text-[#C8FF00] font-bold">
              safety rules
            </span>
            <h2 className="font-display text-2xl leading-none">YOUR PROFILE</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="p-1.5 bg-[#0A0A0A] border-2 border-[#2A3136] hover:bg-[#FFD60A] hover:text-[#0A0A0A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {err && (
          <div className="mb-3 px-3 py-2 bg-[#2B0C0C] border-2 border-[#FF2D2D] text-[#FFD6D6] text-xs font-bold">
            {err}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="font-mono-num text-xs font-bold uppercase text-[#FFD60A]">Name</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full px-3 py-2 border-2 border-[#2A3136] bg-[#0A0A0A] text-sm text-[#FFF4E0] focus:border-[#FFD60A]"
              />
            </label>
            <label className="block">
              <span className="font-mono-num text-xs font-bold uppercase text-[#FFD60A]">City</span>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1 w-full px-3 py-2 border-2 border-[#2A3136] bg-[#0A0A0A] text-sm text-[#FFF4E0] focus:border-[#FFD60A]"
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
            <span className="font-mono-num text-xs font-bold uppercase text-[#FFD60A]">
              Delivery address
            </span>
            <input
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1 w-full px-3 py-2 border-2 border-[#2A3136] bg-[#0A0A0A] text-sm text-[#FFF4E0] focus:border-[#FFD60A]"
            />
          </label>

          <label className="block">
            <span className="font-mono-num text-xs font-bold uppercase text-[#FFD60A]">
              Default budget (₹)
            </span>
            <input
              type="number"
              min={50}
              max={50000}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 border-2 border-[#2A3136] bg-[#0A0A0A] font-mono-num text-sm text-[#FFF4E0] focus:border-[#FFD60A]"
            />
          </label>

          <div>
            <span className="font-mono-num text-xs font-bold uppercase text-[#FFD60A] block mb-1.5">
              Diet
            </span>
            <div className="flex flex-wrap gap-1.5">
              {ALL_DIETS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDiet(d)}
                  className={`px-3 py-1.5 text-xs font-bold uppercase border-2 cursor-pointer ${
                    diet === d
                      ? "bg-[#C8FF00] text-[#0A0A0A] border-[#0A0A0A]"
                      : "bg-[#0A0A0A] border-[#2A3136] text-[#FFF4E0]"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="font-mono-num text-xs font-bold uppercase text-[#FFD60A] block mb-1.5">
              Allergens to block
            </span>
            <div className="flex flex-wrap gap-1.5">
              {ALL_ALLERGENS.map((a) => {
                const active = allergens.includes(a);
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => toggleAllergen(a)}
                    className={`px-3 py-1.5 text-xs font-bold uppercase border-2 cursor-pointer ${
                      active
                        ? "bg-[#FF4D12] text-[#0A0A0A] border-[#0A0A0A]"
                        : "bg-[#0A0A0A] border-[#2A3136] text-[#FFF4E0]"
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
              className="px-4 py-2 bg-[#0A0A0A] border-2 border-[#2A3136] text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-[#FFD60A] text-[#0A0A0A] btn-hard text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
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
