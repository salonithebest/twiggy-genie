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

function FssaiDot({ vegType }: { vegType: "veg" | "egg" | "nonveg" }) {
  if (vegType === "veg") return <span className="fssai-veg" title="Vegetarian" />;
  if (vegType === "egg") return <span className="fssai-egg" title="Contains egg" />;
  return <span className="fssai-nonveg" title="Non-vegetarian" />;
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
      <div className="min-h-screen flex items-center justify-center bg-[#FF6500] font-display text-lg text-[#FFFAF0] gap-2">
        <Loader2 className="w-5 h-5 animate-spin" /> Loading watch party...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFFAF0] p-6">
        <div className="rounded-3xl bg-[#FFFFFF] comic-heavy comic-shadow p-8 text-center">
          <p className="font-display text-2xl text-[#11110F]">Group order not found</p>
        </div>
      </div>
    );
  }

  const memberNames = [...new Set([data.group.host_name, ...data.group.items.map((i) => i.member_name)])];

  return (
    <div className="min-h-screen bg-[#FFFAF0] text-[#11110F] relative overflow-x-hidden">
      {burstText && (
        <div
          key={burstKey}
          aria-hidden="true"
          className="fixed top-24 left-1/2 z-50 px-5 py-2 rounded-full bg-[#5AC52F] comic-border comic-shadow-sm text-[#11110F] font-extrabold text-sm animate-burst-pop pointer-events-none"
        >
          {burstText}
        </div>
      )}

      {/* Floating Pep Pals header */}
      <header className="sticky top-0 z-30 px-3 sm:px-6 pt-2.5 pb-2 bg-[#FF6500]">
        <div className="max-w-6xl mx-auto px-4 h-14 rounded-full bg-[#FFFAF0] comic-heavy comic-shadow-sm flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#FE1701] comic-border text-[#FFFAF0] flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <div className="font-display text-base sm:text-lg leading-none">
                Watch party <span className="text-[#FF6500]">{data.group.code}</span>
              </div>
              <div className="text-[11px] font-bold text-[#5A5344]">
                {data.group.city} · Director: {data.group.host_name}
              </div>
            </div>
          </div>

          <div className="px-4 py-1.5 rounded-full bg-[#FFC521] border-2 border-[#11110F] font-mono-num text-sm font-extrabold shadow-[2px_2px_0_#11110F]">
            {formatINR(data.total)}
          </div>
        </div>
      </header>

      {showHero && (
        <div className="max-w-6xl mx-auto px-4 pt-6">
          <div className="relative rounded-3xl bg-[#FE1701] comic-heavy comic-shadow p-6 sm:p-8 text-[#FFFAF0]">
            <button
              type="button"
              onClick={() => setShowHero(false)}
              aria-label="Close banner"
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#FFFAF0] hover:bg-[#FFC521] text-[#11110F] border-2 border-[#11110F] flex items-center justify-center cursor-pointer transition"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>

            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="relative w-28 h-28 rounded-full overflow-hidden border-[4px] border-[#FFC521] shadow-[0_6px_0_#11110F] shrink-0 animate-float-gentle">
                <img src="/images/north-indian.jpg" alt="Watch party feast" className="w-full h-full object-cover" />
              </div>

              <div className="space-y-2 text-center sm:text-left">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFC521] border-2 border-[#11110F] text-[#11110F] text-xs font-extrabold">
                  <Sparkles className="w-3.5 h-3.5" /> Director: {data.group.host_name}
                </div>
                <h1 className="font-display text-3xl sm:text-4xl leading-tight">
                  Will you... <span className="text-[#FFC521]">feast with us?</span>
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
                        className="flex items-center gap-2 rounded-full bg-[#FFFAF0] text-[#11110F] border-2 border-[#11110F] pl-1 pr-3 py-1 shadow-[2px_2px_0_#11110F]"
                      >
                        <span
                          className={`w-7 h-7 rounded-full border-2 border-[#11110F] flex items-center justify-center font-mono-num text-[10px] font-extrabold ${
                            isDirector ? "bg-[#FFC521] text-[#11110F]" : "bg-[#5AC52F] text-[#11110F]"
                          }`}
                        >
                          {initials}
                        </span>
                        <span className="text-xs font-extrabold">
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
          <div className="rounded-3xl bg-[#FFFFFF] comic-heavy comic-shadow-sm p-5">
            <label className="block">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#FF6500]">
                Your name
              </span>
              <input
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder="Type your name (e.g. Rohan)"
                className="mt-1.5 w-full px-4 py-2.5 rounded-full bg-[#FFFAF0] border-2 border-[#11110F] text-sm font-bold text-[#11110F] placeholder:text-[#8A806E]"
              />
            </label>
            {err && (
              <div className="mt-3 p-3 rounded-2xl bg-[#FFE5E5] border-2 border-[#11110F] text-[#B31924] text-xs font-extrabold">
                {err}
              </div>
            )}
            {msg && (
              <div className="mt-3 p-3 rounded-2xl bg-[#E7F9E0] border-2 border-[#11110F] text-[#0F6E2A] text-xs font-extrabold inline-flex items-center gap-1.5">
                <Check className="w-4 h-4" /> {msg}
              </div>
            )}
          </div>

          {/* Zomato-style menu cards for watch party */}
          <div className="grid sm:grid-cols-2 gap-4">
            {data.dishes.map((d) => (
              <article
                key={d.id}
                className="group rounded-3xl bg-[#FFFFFF] comic-border comic-shadow-sm p-4 flex items-start justify-between gap-3"
              >
                <div className="flex-1 min-w-0 space-y-1.5">
                  <FssaiDot vegType={d.veg_type} />
                  <h3 className="text-sm font-extrabold leading-snug text-[#11110F] line-clamp-2">
                    {d.name}
                  </h3>
                  <p className="text-[11px] font-bold text-[#5A5344]">{d.restaurant_name}</p>
                  <div className="font-mono-num text-sm font-extrabold text-[#11110F]">
                    {formatINR(d.price)}
                  </div>
                </div>

                <div className="relative w-24 shrink-0 pb-3.5">
                  <img
                    src={getDishImage(d.name)}
                    alt={d.name}
                    loading="lazy"
                    className="w-24 h-22 rounded-2xl object-cover border-[3px] border-[#11110F]"
                  />
                  <button
                    type="button"
                    disabled={addingId === d.id || data.group.status !== "OPEN"}
                    onClick={() => void addDish(d.id, d.name)}
                    className="pal-btn absolute bottom-0 left-1/2 -translate-x-1/2 px-3 py-1 rounded-xl bg-[#FFFFFF] hover:bg-[#FFC521] text-[#E23744] hover:text-[#11110F] text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-40"
                  >
                    {addingId === d.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Plus className="w-3 h-3 stroke-[3]" />
                    )}
                    {data.group.status === "OPEN" ? "ADD" : "Merged"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-3xl bg-[#FFFFFF] comic-heavy comic-shadow overflow-hidden">
            <div className="px-5 py-3.5 bg-[#FFC521] border-b-[3px] border-[#11110F] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 stroke-[2.5]" />
                <h2 className="font-display text-base">Party Bag</h2>
              </div>
              <span className="font-mono-num text-base font-extrabold">
                {formatINR(data.total)}
              </span>
            </div>

            <div className="p-4 space-y-2.5 max-h-[60vh] overflow-y-auto bg-[#FFFAF0]">
              {data.group.items.length === 0 ? (
                <p className="py-10 text-center text-sm font-bold text-[#5A5344]">
                  Waiting for friends to add dishes!
                </p>
              ) : (
                data.group.items.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-2xl bg-[#FFFFFF] comic-border flex items-center gap-3"
                  >
                    <img
                      src={getDishImage(item.dish_name)}
                      alt={item.dish_name}
                      className="w-12 h-12 rounded-xl object-cover border-2 border-[#11110F] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-extrabold leading-snug text-[#11110F] line-clamp-2">
                        {item.quantity}× {item.dish_name}
                      </div>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-[#FFC521] border border-[#11110F] text-[#11110F] text-[10px] font-extrabold">
                        {item.member_name}
                      </span>
                    </div>
                    <span className="font-mono-num text-xs font-extrabold text-[#0F8A3B] shrink-0">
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
