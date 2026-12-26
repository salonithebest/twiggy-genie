"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Check, Loader2, Plus, Users, UtensilsCrossed } from "lucide-react";
import { getDishImage } from "@/lib/food-images";
import type { Dish, GroupOrderRecord } from "@/lib/types";
import { formatINR } from "@/lib/utils";
import FoodMarquee from "@/components/FoodMarquee";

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

  async function addDish(dishId: string) {
    if (!memberName.trim()) {
      setErr("Enter your name first so the host knows whose dish this is!");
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
      setMsg("Added to group bag!");
      await load();
    } finally {
      setAddingId(null);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#082718] text-sm text-[#FAF5E9] gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-[#FFCC00]" /> Loading group feast...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF5E9] p-6">
        <div className="bg-white border border-[#E1D6BC] rounded-3xl p-8 text-center">
          <p className="font-bold text-red-700">{err || "Group order not found."}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF5E9]">
      {/* Dark green header */}
      <div className="bg-[#082718] text-[#FAF5E9] py-6 px-4">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#FFCC00] text-[#082718] flex items-center justify-center">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FFCC00]">
                <Users className="w-3.5 h-3.5" /> Group Order · {data.group.code}
              </div>
              <h1 className="text-xl font-extrabold">{data.group.title}</h1>
              <p className="text-xs text-[#C6DCD0]">
                Hosted by {data.group.host_name} · {data.group.city}
                {data.group.diet_filter ? ` · ${data.group.diet_filter} only` : ""}
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-[#B9D8C5]">Group total</div>
            <div className="text-2xl font-extrabold text-[#FFCC00]">
              {formatINR(data.total)}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-[#051B10] py-1.5 px-2 border-b border-[#FFCC00]/25">
        <FoodMarquee variant="slim" />
      </div>

      <div className="max-w-5xl mx-auto py-6 px-4 grid md:grid-cols-12 gap-5">
        <div className="md:col-span-8 bg-white border border-[#E1D6BC] rounded-3xl p-5 space-y-4">
          <label className="block">
            <span className="text-xs font-extrabold text-[#082718]">Your name</span>
            <input
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              placeholder="e.g. Rohan"
              className="mt-1 w-full max-w-xs px-3.5 py-2 rounded-xl border border-[#DFD3B5] bg-[#FAF5E9] text-sm focus:outline-none focus:ring-2 focus:ring-[#009B4D]/35"
            />
          </label>

          {err && (
            <div className="px-3 py-2 rounded-xl bg-red-50 text-red-700 text-xs font-semibold">{err}</div>
          )}
          {msg && (
            <div className="px-3 py-2 rounded-xl bg-emerald-50 text-[#009B4D] text-xs font-bold inline-flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" /> {msg}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            {data.dishes.map((d) => (
              <div
                key={d.id}
                className="group rounded-2xl border border-[#E1D6BC] bg-[#FAF5E9]/60 overflow-hidden flex flex-col justify-between"
              >
                <div className="relative h-28 overflow-hidden">
                  <img
                    src={getDishImage(d.name)}
                    alt={d.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#082718]/90 text-[#FFCC00] text-xs font-extrabold">
                    {formatINR(d.price)}
                  </span>
                </div>
                <div className="p-3 space-y-2">
                  <div>
                    <div className="text-xs font-extrabold text-[#082718]">{d.name}</div>
                    <p className="text-[11px] text-[#567060] mt-0.5">
                      {d.restaurant_name} · {d.veg_type}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={addingId === d.id || data.group.status !== "OPEN"}
                    onClick={() => addDish(d.id)}
                    className="w-full py-1.5 rounded-xl bg-[#082718] hover:bg-[#FFCC00] text-[#FFCC00] hover:text-[#082718] text-xs font-extrabold inline-flex items-center justify-center gap-1 transition cursor-pointer disabled:opacity-40"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {data.group.status === "OPEN" ? "Add to group" : "Merged"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="md:col-span-4 bg-white border border-[#E1D6BC] rounded-3xl p-5 space-y-3 h-fit">
          <h2 className="text-sm font-extrabold text-[#082718]">Live Group Bag ({data.group.items.length})</h2>
          {data.group.items.length === 0 ? (
            <p className="text-xs text-[#567060] py-6 text-center">No items yet — add yours!</p>
          ) : (
            <div className="space-y-2">
              {data.group.items.map((item) => (
                <div
                  key={item.id}
                  className="p-2.5 rounded-xl bg-[#FAF5E9] border border-[#E8DFC8] flex items-center gap-2.5 text-xs"
                >
                  <img
                    src={getDishImage(item.dish_name)}
                    alt={item.dish_name}
                    className="w-10 h-10 rounded-lg object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-extrabold truncate">
                      {item.quantity}× {item.dish_name}
                    </div>
                    <div className="text-[10px] text-[#567060]">
                      by <span className="font-bold">{item.member_name}</span>
                    </div>
                  </div>
                  <span className="font-extrabold">
                    {formatINR(item.unit_price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
