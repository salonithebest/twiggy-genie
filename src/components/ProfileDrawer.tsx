"use client";

import { useState } from "react";
import { Loader2, MapPin, ShieldCheck, X } from "lucide-react";
import { ALL_ALLERGENS, ALL_DIETS, CITIES, type Diet, type PublicUser } from "@/lib/types";
import LocationPickerModal from "./LocationPickerModal";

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
  const [mapOpen, setMapOpen] = useState(false);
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
    <div className="fixed inset-0 z-50 bg-[#11110F]/65 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-label="Edit taste and safety profile"
        className="w-full max-w-lg rounded-3xl bg-[#FFFAF0] comic-heavy comic-shadow-lg p-6 text-[#11110F]"
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-[#5AC52F] comic-border text-[#11110F] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl leading-none">Your Profile</h2>
              <p className="text-xs font-bold text-[#5A5344] mt-0.5">
                Diet, allergens &amp; default budget
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="p-2 rounded-full bg-[#FFFFFF] hover:bg-[#FE1701] hover:text-[#FFFAF0] border-2 border-[#11110F] text-[#11110F] cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {err && (
          <div className="mb-3 px-3.5 py-2.5 rounded-2xl bg-[#FFE5E5] border-2 border-[#11110F] text-[#B31924] text-xs font-extrabold">
            {err}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-extrabold text-[#11110F]">Name</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full px-3.5 py-2.5 rounded-2xl border-2 border-[#11110F] bg-[#FFFFFF] text-sm font-semibold text-[#11110F]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-extrabold text-[#11110F]">Kitchen hub</span>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1 w-full px-3.5 py-2.5 rounded-2xl border-2 border-[#11110F] bg-[#FFFFFF] text-sm font-semibold text-[#11110F]"
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              {address && !address.toLowerCase().includes(city.toLowerCase()) && (
                <span className="mt-1 block text-[10px] font-bold text-[#FF6500]">
                  Pinned area shown in navbar · served from {city} hub
                </span>
              )}
            </label>
          </div>

          <label className="block">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#11110F]">Delivery address</span>
              <button
                type="button"
                onClick={() => setMapOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFC521] border-2 border-[#11110F] text-[10px] font-extrabold text-[#11110F] cursor-pointer"
              >
                <MapPin className="w-3 h-3 text-[#E23744]" /> Pick on map
              </button>
            </div>
            <input
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1 w-full px-3.5 py-2.5 rounded-2xl border-2 border-[#11110F] bg-[#FFFFFF] text-sm font-semibold text-[#11110F]"
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-[#11110F]">Default budget (₹)</span>
            <input
              type="number"
              min={50}
              max={50000}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="mt-1 w-full px-3.5 py-2.5 rounded-2xl border-2 border-[#11110F] bg-[#FFFFFF] font-mono-num text-sm font-bold text-[#11110F]"
            />
          </label>

          <div>
            <span className="text-xs font-extrabold text-[#11110F] block mb-2">Diet</span>
            <div className="flex flex-wrap gap-2">
              {ALL_DIETS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDiet(d)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold capitalize border-2 border-[#11110F] transition cursor-pointer ${
                    diet === d
                      ? "bg-[#5AC52F] text-[#11110F] shadow-[2px_2px_0_#11110F]"
                      : "bg-[#FFFFFF] text-[#11110F] hover:bg-[#FFC521]/40"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="text-xs font-extrabold text-[#11110F] block mb-2">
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
                    className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border-2 border-[#11110F] transition cursor-pointer ${
                      active
                        ? "bg-[#FE1701] text-[#FFFAF0] shadow-[2px_2px_0_#11110F]"
                        : "bg-[#FFFFFF] text-[#11110F] hover:bg-[#FFE5E5]"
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
              className="px-4 py-2 rounded-full bg-[#F3EAD6] border-2 border-[#11110F] text-xs font-extrabold text-[#11110F] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="pal-btn px-5 py-2 rounded-full bg-[#FFC521] text-[#11110F] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Save profile
            </button>
          </div>
        </form>
      </div>

      {mapOpen && (
        <LocationPickerModal
          currentCity={city}
          currentAddress={address}
          onClose={() => setMapOpen(false)}
          onConfirm={({ city: nextCity, address: nextAddress }) => {
            setCity(nextCity);
            setAddress(nextAddress);
          }}
        />
      )}
    </div>
  );
}
