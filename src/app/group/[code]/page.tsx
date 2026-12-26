"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Check, Loader2, Plus, ShoppingBag, Users, X } from "lucide-react";
import { getDishImage } from "@/lib/food-images";
import type { Dish, GroupOrderRecord } from "@/lib/types";
import { formatINR } from "@/lib/utils";

interface GroupResponse {
  group: GroupOrderRecord;
  dishes: (Dish & { restaurant_name: string })[];
  total: number;
}

/**
 * Scene 9: Group Feast as a Watch Party.
 * Square member avatars, reaction burst on add, host labeled "Director.",
 * solid contrast strips, full 2-line dish names, zero ovals/pills.
 */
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
    else setErr("scene not found. try a different craving.");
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
      <div className="min-h-screen flex items-center justify-center bg-[#0A0A0A] font-mono-num text-sm text-[#FFD60A] gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading watch party...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A0A0A] p-6">
        <div className="bg-[#12171A] border-2 border-[#FF4D12] shadow-hard-orange p-8 text-center animate-camera-shake">
          <p className="font-display text-3xl text-[#FFD60A]">
            scene not found. try a different craving.
          </p>
        </div>
      </div>
    );
  }

  // Unique square avatars for Watch Party members
  const memberNames = [...new Set([data.group.host_name, ...data.group.items.map((i) => i.member_name)])];

  return (
    <div className="min-h-screen cinema-grade text-[#FFF4E0] relative overflow-x-hidden">
      <div className="film-grain" aria-hidden="true" />

      {/* Reaction burst overlay when someone adds an item */}
      {burstText && (
        <div
          key={burstKey}
          aria-hidden="true"
          className="fixed top-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-[#C8FF00] text-[#0A0A0A] border-2 border-[#0A0A0A] shadow-hard font-display text-xl animate-burst-pop pointer-events-none"
        >
          {burstText}
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 bg-[#0A0A0A] border-b-2 border-[#2A3136] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-8 h-8 bg-[#FF4D12] border-2 border-[#FFF4E0] flex items-center justify-center font-display text-lg text-[#0A0A0A]">
            T
          </span>
          <div>
            <div className="font-display text-xl leading-none">
              WATCH PARTY <span className="text-[#FFD60A]">{data.group.code}</span>
            </div>
            <div className="font-mono-num text-[10px] text-[#D1C4AC] uppercase">
              {data.group.city} · Director: {data.group.host_name}
            </div>
          </div>
        </div>

        <div className="px-3 py-1.5 bg-[#FFD60A] text-[#0A0A0A] border-2 border-[#0A0A0A] font-mono-num text-sm font-bold">
          {formatINR(data.total)}
        </div>
      </header>

      {/* Dismissible Top-Center Watch Party Hero */}
      {showHero && (
        <div className="max-w-6xl mx-auto px-4 pt-6">
          <div className="relative bg-[#072128] border-2 border-[#FFD60A] shadow-hard-orange p-5 sm:p-7">
            <button
              type="button"
              onClick={() => setShowHero(false)}
              aria-label="Close banner"
              className="absolute top-3 right-3 w-8 h-8 bg-[#0A0A0A] hover:bg-[#FFD60A] text-[#FFF4E0] hover:text-[#0A0A0A] border-2 border-[#FFF4E0] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="w-28 h-28 border-4 border-[#FFD60A] shrink-0 overflow-hidden bg-[#0A0A0A]">
                <img
                  src="/images/north-indian.jpg"
                  alt="Watch party feast"
                  className="w-full h-full object-cover animate-push-in"
                />
              </div>

              <div className="space-y-2 text-center sm:text-left">
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-[#FF4D12] text-[#0A0A0A] font-mono-num text-[10px] font-bold uppercase">
                  <Users className="w-3 h-3" /> Director: {data.group.host_name}
                </div>
                <h1 className="font-display text-4xl sm:text-5xl leading-none">
                  WILL YOU... <span className="text-[#FFD60A]">FEAST WITH US?</span>
                </h1>
                {/* Square member avatars */}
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
                      <div key={`${name}-${i}`} className="flex items-center gap-1.5 bg-[#0A0A0A] border border-[#2A3136] pr-2.5">
                        <span
                          className={`w-8 h-8 flex items-center justify-center font-mono-num text-xs font-bold ${
                            isDirector
                              ? "bg-[#FFD60A] text-[#0A0A0A]"
                              : "bg-[#C8FF00] text-[#0A0A0A]"
                          }`}
                        >
                          {initials}
                        </span>
                        <span className="text-xs font-bold text-[#FFF4E0]">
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

      {/* Main grid */}
      <main className="max-w-6xl mx-auto px-4 py-6 grid lg:grid-cols-12 gap-5">
        <section className="lg:col-span-8 space-y-4">
          <div className="bg-[#12171A] border-2 border-[#FFD60A] shadow-hard p-4">
            <label className="block">
              <span className="font-mono-num text-xs font-bold uppercase text-[#FFD60A]">
                1. Your name (cast credit)
              </span>
              <input
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder="Type your name (e.g. Rohan)"
                className="mt-1.5 w-full px-4 py-2.5 bg-[#0A0A0A] border-2 border-[#2A3136] focus:border-[#FFD60A] text-base font-bold text-[#FFF4E0] placeholder:text-[#7D888F]"
              />
            </label>
            {err && (
              <div className="mt-3 p-2.5 bg-[#2B0C0C] border-2 border-[#FF2D2D] text-[#FFD6D6] text-xs font-bold animate-camera-shake">
                {err}
              </div>
            )}
            {msg && (
              <div className="mt-3 p-2.5 bg-[#112408] border-2 border-[#C8FF00] text-[#C8FF00] text-xs font-bold inline-flex items-center gap-1.5">
                <Check className="w-4 h-4" /> {msg}
              </div>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {data.dishes.map((d) => (
              <article
                key={d.id}
                className="bg-[#12171A] border-2 border-[#2A3136] hover:border-[#FFD60A] shadow-hard cut-corner overflow-hidden flex flex-col justify-between"
              >
                <div className="relative h-36 overflow-hidden">
                  <img
                    src={getDishImage(d.name)}
                    alt={d.name}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                  <span
                    className={`absolute top-0 left-0 px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase ${
                      d.veg_type === "veg"
                        ? "bg-[#C8FF00] text-[#0A0A0A]"
                        : d.veg_type === "egg"
                        ? "bg-[#FFD60A] text-[#0A0A0A]"
                        : "bg-[#FF4D12] text-[#0A0A0A]"
                    }`}
                  >
                    {d.veg_type}
                  </span>
                  <span className="ticket-notch absolute bottom-2 right-2 px-3 py-1 bg-[#FFD60A] text-[#0A0A0A] font-mono-num text-xs font-bold">
                    {formatINR(d.price)}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="font-display text-xl leading-tight text-[#FFF4E0] line-clamp-2">
                      {d.name}
                    </h3>
                    <p className="text-xs text-[#D1C4AC] mt-0.5">{d.restaurant_name}</p>
                  </div>
                  <button
                    type="button"
                    disabled={addingId === d.id || data.group.status !== "OPEN"}
                    onClick={() => void addDish(d.id, d.name)}
                    className="w-full py-2.5 bg-[#FFD60A] hover:bg-[#C8FF00] text-[#0A0A0A] btn-hard text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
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
          <div className="sticky top-20 bg-[#12171A] border-2 border-[#FFD60A] shadow-hard overflow-hidden">
            <div className="px-4 py-3 bg-[#0A0A0A] border-b-2 border-[#2A3136] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#FFD60A]" />
                <h2 className="font-display text-lg">PARTY BAG</h2>
              </div>
              <span className="font-mono-num text-base font-bold text-[#FFD60A]">
                {formatINR(data.total)}
              </span>
            </div>

            <div className="p-4 space-y-2.5 max-h-[60vh] overflow-y-auto">
              {data.group.items.length === 0 ? (
                <p className="py-8 text-center font-display text-xl text-[#D1C4AC]">
                  scene not found. try a different craving.
                </p>
              ) : (
                data.group.items.map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 bg-[#0A0A0A] border-2 border-[#2A3136] flex items-center gap-3"
                  >
                    <img
                      src={getDishImage(item.dish_name)}
                      alt={item.dish_name}
                      className="w-12 h-12 object-cover shrink-0 border border-[#FFD60A]"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-display text-sm leading-tight text-[#FFF4E0] line-clamp-2">
                        {item.quantity}× {item.dish_name}
                      </div>
                      <span className="inline-block mt-0.5 px-1.5 py-0.5 bg-[#FFD60A] text-[#0A0A0A] font-mono-num text-[10px] font-bold">
                        {item.member_name}
                      </span>
                    </div>
                    <span className="font-mono-num text-xs font-bold text-[#C8FF00] shrink-0">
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
