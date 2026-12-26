"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  Check,
  Flame,
  Loader2,
  Plus,
  ShoppingBag,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import FoodMarquee from "@/components/FoodMarquee";
import MoodHeadline from "@/components/MoodHeadline";
import { getDishImage } from "@/lib/food-images";
import type { Dish, GroupOrderRecord } from "@/lib/types";
import { formatINR } from "@/lib/utils";

interface GroupResponse {
  group: GroupOrderRecord;
  dishes: (Dish & { restaurant_name: string })[];
  total: number;
}

export default function GroupOrderPage() {
  const params = useParams<{ code: string }>();
  const code = String(params.code || "").toUpperCase();
  const [data, setData] = useState<GroupResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [memberName, setMemberName] = useState("");
  const [addingId, setAddingId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [showInviteHero, setShowInviteHero] = useState(true);

  const load = useCallback(async () => {
    const res = await fetch(`/api/group/${code}`);
    if (res.ok) {
      setData(await res.json());
    } else {
      setErr("Group order not found.");
    }
    setLoading(false);
  }, [code]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 4000);
    return () => clearInterval(timer);
  }, [load]);

  async function addDish(dishId: string, dishName: string) {
    if (!memberName.trim()) {
      setErr("Type your name at the top first so everyone knows which dish is yours!");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setAddingId(dishId);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch(`/api/group/${code}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          member_name: memberName.trim(),
          dish_id: dishId,
          quantity: 1,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Could not add dish.");
        return;
      }
      setMsg(`${memberName.trim()} added ${dishName}!`);
      await load();
    } finally {
      setAddingId(null);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0B0D0B] text-sm font-bold text-[#FFC900] gap-2">
        <Loader2 className="w-5 h-5 animate-spin" /> Opening the group feast...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0B0D0B] p-6">
        <div className="bg-[#141714] border-2 border-[#FF5E1A] rounded-[28px] p-8 text-center text-[#FFF7E6]">
          <p className="font-display text-xl font-extrabold text-[#FFC900]">
            {err || "Group order not found."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0D0B] text-[#FFF7E6] overflow-x-hidden">
      {/* Top Navbar */}
      <header className="px-4 sm:px-6 h-16 bg-[#101310] border-b-2 border-[#232923] flex items-center justify-between gap-3 sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-[#FFC900] border-2 border-[#0B0D0B] flex items-center justify-center text-xl">
            🍔
          </div>
          <div>
            <div className="font-display text-lg font-extrabold leading-none">
              twiggy<span className="text-[#FFC900]">.</span>{" "}
              <span className="text-xs font-black text-[#FF5E1A] uppercase tracking-wider">
                Group Feast
              </span>
            </div>
            <div className="text-[10px] text-[#95A498] font-bold mt-0.5">
              Code: <span className="text-[#FFC900]">{data.group.code}</span> · {data.group.city}
            </div>
          </div>
        </div>

        <div className="px-4 py-1.5 rounded-full bg-[#1C211C] border-2 border-[#FFC900] text-sm font-black text-[#FFC900]">
          Bag: {formatINR(data.total)}
        </div>
      </header>

      {/* Viral continuous food ribbon */}
      <div className="bg-[#070907] border-b-2 border-[#1F251F] px-2 py-1">
        <FoodMarquee variant="slim" />
      </div>

      {/* Top-Center Velvet Crimson Invite Banner (dismissible with X top-right!) */}
      {showInviteHero && (
        <div className="max-w-5xl mx-auto px-4 pt-6">
          <div className="relative rounded-[32px] overflow-hidden border-2 border-[#FFC900] bg-gradient-to-br from-[#6B0A1A] via-[#4A0712] to-[#1D0408] p-6 sm:p-8 shadow-[0_24px_70px_-20px_rgba(255,94,26,0.4)]">
            <button
              type="button"
              onClick={() => setShowInviteHero(false)}
              aria-label="Dismiss banner"
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/45 hover:bg-[#FFC900] text-[#FFF7E6] hover:text-[#0B0D0B] border-2 border-white/25 hover:border-[#0B0D0B] flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4 stroke-[3]" />
            </button>

            <div className="grid md:grid-cols-12 gap-6 items-center">
              {/* Ring box food plate */}
              <div className="md:col-span-4 flex justify-center">
                <div className="relative w-44 h-40 flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full bg-[#FFC900]/25 blur-2xl" />
                  <div className="absolute top-0 w-32 h-14 rounded-t-[24px] bg-gradient-to-b from-[#A3142C] to-[#5E0A18] border-2 border-[#FF8FA3]/35 -rotate-3" />
                  <div className="absolute bottom-1 w-36 h-22 rounded-[24px] bg-gradient-to-b from-[#8A1025] to-[#3B050E] border-2 border-[#FFC900]/50 shadow-2xl" />
                  <div className="relative z-10 w-28 h-28 rounded-full overflow-hidden ring-4 ring-[#FFC900] shadow-[0_0_28px_rgba(255,201,0,0.65)] animate-burger-bounce">
                    <img
                      src="/images/north-indian.jpg"
                      alt="Group feast"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <Sparkles className="absolute top-2 left-2 w-5 h-5 text-[#FFC900]" />
                </div>
              </div>

              <div className="md:col-span-8 text-center md:text-left space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFC900] text-[#0B0D0B] text-[10px] font-black uppercase tracking-wider">
                  <Users className="w-3.5 h-3.5" /> Hosted by {data.group.host_name}
                </div>
                <h1 className="font-display text-3xl sm:text-5xl font-extrabold leading-[1.02] tracking-tight text-[#FFF7E6]">
                  Will you... <span className="text-[#FFC900]">eat with us?</span>
                </h1>
                <p className="text-sm text-[#F5D6DC] font-medium">
                  {data.group.title} · {data.group.city}
                  {data.group.diet_filter
                    ? ` · Strictly ${data.group.diet_filter.toUpperCase()} only`
                    : " · All cravings welcome"}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* High-contrast MOOD Headline */}
      <div className="max-w-5xl mx-auto px-4 pt-6 pb-2">
        <MoodHeadline />
      </div>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-5 grid lg:grid-cols-12 gap-5">
        {/* Left: Friend Name Input + Food Grid */}
        <section className="lg:col-span-8 space-y-4">
          {/* Ultra-readable Name Input Bar */}
          <div className="bg-[#141714] border-2 border-[#FFC900]/60 rounded-[24px] p-4 sm:p-5 chunky-card">
            <label className="block">
              <span className="font-display text-sm font-extrabold text-[#FFC900] uppercase tracking-wider block mb-1.5">
                1. What&apos;s your name?
              </span>
              <input
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder="Type your name here (e.g. Rohan, Priya)..."
                className="w-full px-4 py-3 rounded-2xl border-2 border-[#364036] bg-[#0B0D0B] text-base font-bold text-[#FFF7E6] placeholder:text-[#7E8C81] focus:outline-none focus:border-[#FFC900]"
              />
            </label>

            {err && (
              <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-red-500/20 border-2 border-red-500/50 text-red-200 text-xs font-bold">
                {err}
              </div>
            )}
            {msg && (
              <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-[#00C853]/20 border-2 border-[#00C853] text-[#7CFFAF] text-xs font-black inline-flex items-center gap-1.5">
                <Check className="w-4 h-4" /> {msg}
              </div>
            )}
          </div>

          {/* Dish Picker Grid */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-extrabold text-[#FFF7E6] inline-flex items-center gap-2">
                <Flame className="w-5 h-5 text-[#FF5E1A]" /> 2. Pick your dishes
              </h2>
              <span className="text-xs font-bold text-[#00C853]">
                {data.dishes.length} tasty options
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              {data.dishes.map((d) => (
                <div
                  key={d.id}
                  className="group rounded-[24px] border-2 border-[#2A312A] hover:border-[#FFC900] bg-[#141714] overflow-hidden flex flex-col justify-between chunky-card transition"
                >
                  <div className="relative h-36 overflow-hidden">
                    <img
                      src={getDishImage(d.name)}
                      alt={d.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#141714] via-transparent to-transparent" />
                    <span className="absolute top-2.5 right-2.5 px-3 py-1 rounded-full bg-[#FFC900] text-[#0B0D0B] text-xs font-black border-2 border-[#0B0D0B]">
                      {formatINR(d.price)}
                    </span>
                    <span
                      className={`absolute top-2.5 left-2.5 text-[10px] font-black px-2 py-0.5 rounded-md uppercase ${
                        d.veg_type === "veg"
                          ? "bg-[#00C853] text-[#0B0D0B]"
                          : d.veg_type === "egg"
                          ? "bg-[#FFC900] text-[#0B0D0B]"
                          : "bg-red-600 text-white"
                      }`}
                    >
                      {d.veg_type}
                    </span>
                  </div>

                  <div className="p-4 space-y-3">
                    <div>
                      <h3 className="font-display text-base font-extrabold text-[#FFF7E6] leading-snug">
                        {d.name}
                      </h3>
                      <p className="text-xs font-semibold text-[#A3B0A6] mt-0.5">
                        {d.restaurant_name}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={addingId === d.id || data.group.status !== "OPEN"}
                      onClick={() => addDish(d.id, d.name)}
                      className="w-full py-2.5 rounded-xl bg-[#FFC900] hover:bg-[#00C853] text-[#0B0D0B] border-2 border-[#0B0D0B] text-xs font-black inline-flex items-center justify-center gap-1.5 chunky-btn cursor-pointer disabled:opacity-40"
                    >
                      {addingId === d.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Plus className="w-4 h-4 stroke-[3]" />
                      )}
                      {data.group.status === "OPEN" ? "Add to Group Feast" : "Order Merged"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right: High-Contrast Live Group Bag */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 bg-[#141714] border-2 border-[#2A312A] rounded-[28px] overflow-hidden chunky-card">
            <div className="px-5 py-4 bg-[#101310] border-b-2 border-[#232923] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FFC900] text-[#0B0D0B] border-2 border-[#0B0D0B] flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-display text-base font-extrabold text-[#FFF7E6] leading-none">
                    Live Group Bag
                  </h2>
                  <p className="text-[11px] font-bold text-[#95A498] mt-0.5">
                    {data.group.items.length} item{data.group.items.length === 1 ? "" : "s"} added
                  </p>
                </div>
              </div>
              <span className="font-display text-lg font-extrabold text-[#FFC900]">
                {formatINR(data.total)}
              </span>
            </div>

            <div className="p-4 space-y-2.5 max-h-[60vh] overflow-y-auto">
              {data.group.items.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <div className="text-4xl animate-burger-bounce inline-block">🍔</div>
                  <p className="font-display text-base font-extrabold text-[#FFF7E6]">
                    Waiting for hungry friends!
                  </p>
                  <p className="text-xs text-[#95A498]">
                    Enter your name &amp; tap any dish to drop it in here.
                  </p>
                </div>
              ) : (
                data.group.items.map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-2xl bg-[#1C211C] border-2 border-[#2C342C] flex items-center gap-3"
                  >
                    <img
                      src={getDishImage(item.dish_name)}
                      alt={item.dish_name}
                      className="w-12 h-12 rounded-xl object-cover shrink-0 border border-[#FFC900]/40"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-extrabold text-[#FFF7E6] truncate">
                        {item.quantity}× {item.dish_name}
                      </div>
                      <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-[#FFC900]/20 text-[#FFC900] text-[10px] font-black">
                        {item.member_name}
                      </span>
                    </div>
                    <span className="text-xs font-black text-[#00C853] shrink-0">
                      {formatINR(item.unit_price * item.quantity)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
