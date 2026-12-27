"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Check, Loader2, Plus, ShoppingBag, Sparkles, Users, X } from "lucide-react";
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
  const [showHero, setShowHero] = useState(true);
  const [burstKey, setBurstKey] = useState(0);
  const [burstText, setBurstText] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/group/${code}`);
    if (res.ok) setData(await res.json());
    else setErr("Group order not found.");
    setLoading(false);
  }, [code]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 4000);
    return () => clearInterval(timer);
  }, [load]);

  async function addDish(dishId: string, dishName: string) {
    if (!memberName.trim()) {
      setErr("Enter your name first so the Director knows who added this.");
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
      setMsg(`${memberName.trim()} added ${dishName}.`);
      setBurstText(`+1 ${dishName}`);
      setBurstKey((k) => k + 1);
      await load();
    } finally {
      setAddingId(null);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center cinema-grade text-sm text-[#FFD13B] gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading watch party...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center cinema-grade p-6">
        <div className="rounded-3xl bg-[#171513] border border-white/10 p-8 text-center shadow-2xl">
          <p className="font-display text-2xl text-[#FFD13B]">Group order not found</p>
        </div>
      </div>
    );
  }

  const memberNames = [...new Set([data.group.host_name, ...data.group.items.map((i) => i.member_name)])];

  return (
    <div className="min-h-screen cinema-grade text-[#FFF7EA] relative overflow-x-hidden">
      <div className="film-grain" aria-hidden="true" />

      {burstText && (
        <div
          key={burstKey}
          aria-hidden="true"
          className="fixed top-24 left-1/2 z-50 px-5 py-2 rounded-full bg-[#22D36B] text-[#0D0C0B] font-bold text-sm shadow-2xl animate-burst-pop pointer-events-none"
        >
          {burstText}
        </div>
      )}

      <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 bg-[#12100E]/85 backdrop-blur-xl border-b border-white/[0.08] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#FFD13B] to-[#FF5722] text-[#0D0C0B] flex items-center justify-center font-bold">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <div className="font-display text-lg leading-none">
              Watch party <span className="text-[#FFD13B]">{data.group.code}</span>
            </div>
            <div className="text-[11px] text-[#C9BFA9]">
              {data.group.city} · Director: {data.group.host_name}
            </div>
          </div>
        </div>

        <div className="px-4 py-1.5 rounded-full bg-[#FFD13B] text-[#0D0C0B] font-mono-num text-sm font-bold shadow">
          {formatINR(data.total)}
        </div>
      </header>

      {showHero && (
        <div className="max-w-6xl mx-auto px-4 pt-6">
          <div className="relative rounded-3xl bg-gradient-to-r from-[#6B0A1A] via-[#4A0712] to-[#1F090E] border border-[#FFD13B]/30 p-6 sm:p-8 shadow-2xl">
            <button
              type="button"
              onClick={() => setShowHero(false)}
              aria-label="Close banner"
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/40 hover:bg-[#FFD13B] text-[#FFF7EA] hover:text-[#0D0C0B] border border-white/20 flex items-center justify-center cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="relative w-28 h-28 rounded-full overflow-hidden ring-4 ring-[#FFD13B] shadow-xl shrink-0 animate-float-gentle">
                <img src="/images/north-indian.jpg" alt="Watch party feast" className="w-full h-full object-cover" />
              </div>

              <div className="space-y-2 text-center sm:text-left">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFD13B] text-[#0D0C0B] text-xs font-bold">
                  <Sparkles className="w-3.5 h-3.5" /> Director: {data.group.host_name}
                </div>
                <h1 className="font-display text-3xl sm:text-4xl leading-tight">
                  Will you... <span className="text-[#FFD13B]">feast with us?</span>
                </h1>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-2">
                  {memberNames.map((name, i) => {
                    const isDirector = name === data.group.host_name;
                    const initials = name
                      .split(" ")
                      .map((p) => p[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase();
                    return (
                      <div
                        key={`${name}-${i}`}
                        className="flex items-center gap-2 rounded-full bg-black/40 border border-white/15 pl-1 pr-3 py-1"
                      >
                        <span
                          className={`w-7 h-7 rounded-full flex items-center justify-center font-mono-num text-[10px] font-bold ${
                            isDirector ? "bg-[#FFD13B] text-[#0D0C0B]" : "bg-[#22D36B] text-[#0D0C0B]"
                          }`}
                        >
                          {initials}
                        </span>
                        <span className="text-xs font-semibold">
                          {name}
                          {isDirector ? " (Director)" : ""}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="max-w-6xl mx-auto px-4 py-6 grid lg:grid-cols-12 gap-5">
        <section className="lg:col-span-8 space-y-4">
          <div className="rounded-3xl bg-[#171513] border border-white/10 p-5 shadow-xl">
            <label className="block">
              <span className="text-xs font-bold text-[#FFD13B]">Your name</span>
              <input
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder="Type your name (e.g. Rohan)"
                className="mt-1.5 w-full px-4 py-2.5 rounded-2xl bg-[#0F0E0C] border border-white/10 focus:border-[#FFD13B]/60 text-sm font-semibold text-[#FFF7EA] placeholder:text-[#8E8574]"
              />
            </label>
            {err && (
              <div className="mt-3 p-3 rounded-2xl bg-[#2C1412] border border-[#FF5722]/40 text-[#FFD6CC] text-xs font-semibold">
                {err}
              </div>
            )}
            {msg && (
              <div className="mt-3 p-3 rounded-2xl bg-[#112619] border border-[#22D36B]/40 text-[#6CF0A1] text-xs font-semibold inline-flex items-center gap-1.5">
                <Check className="w-4 h-4" /> {msg}
              </div>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {data.dishes.map((d) => (
              <article
                key={d.id}
                className="group rounded-3xl bg-[#171513] border border-white/[0.09] hover:border-[#FFD13B]/50 overflow-hidden flex flex-col justify-between shadow-xl transition"
              >
                <div className="relative h-36 overflow-hidden">
                  <img
                    src={getDishImage(d.name)}
                    alt={d.name}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <span
                    className={`absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      d.veg_type === "veg"
                        ? "bg-[#22D36B] text-[#0D0C0B]"
                        : d.veg_type === "egg"
                        ? "bg-[#FFD13B] text-[#0D0C0B]"
                        : "bg-[#FF5722] text-white"
                    }`}
                  >
                    {d.veg_type}
                  </span>
                  <span className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-[#FFD13B] text-[#0D0C0B] font-mono-num text-xs font-bold shadow">
                    {formatINR(d.price)}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold leading-snug text-[#FFF7EA] line-clamp-2">
                      {d.name}
                    </h3>
                    <p className="text-xs text-[#C9BFA9] mt-0.5">{d.restaurant_name}</p>
                  </div>
                  <button
                    type="button"
                    disabled={addingId === d.id || data.group.status !== "OPEN"}
                    onClick={() => void addDish(d.id, d.name)}
                    className="w-full py-2.5 rounded-2xl bg-[#FFD13B] hover:bg-[#22D36B] text-[#0D0C0B] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition disabled:opacity-40"
                  >
                    {addingId === d.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    {data.group.status === "OPEN" ? "Add to watch party" : "Merged"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <aside className="lg:col-span-4">
          <div className="sticky top-20 rounded-3xl bg-[#171513] border border-white/10 shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-[#141210] border-b border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#FFD13B]" />
                <h2 className="font-display text-base">Party Bag</h2>
              </div>
              <span className="font-mono-num text-base font-bold text-[#FFD13B]">
                {formatINR(data.total)}
              </span>
            </div>

            <div className="p-4 space-y-2.5 max-h-[60vh] overflow-y-auto">
              {data.group.items.length === 0 ? (
                <p className="py-10 text-center text-sm text-[#C9BFA9]">
                  Waiting for friends to add dishes!
                </p>
              ) : (
                data.group.items.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-2xl bg-[#1E1B18] border border-white/[0.08] flex items-center gap-3"
                  >
                    <img
                      src={getDishImage(item.dish_name)}
                      alt={item.dish_name}
                      className="w-12 h-12 rounded-xl object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold leading-snug text-[#FFF7EA] line-clamp-2">
                        {item.quantity}× {item.dish_name}
                      </div>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-[#FFD13B]/15 text-[#FFD13B] text-[10px] font-bold">
                        {item.member_name}
                      </span>
                    </div>
                    <span className="font-mono-num text-xs font-bold text-[#22D36B] shrink-0">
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
