"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CloudSun,
  Flame,
  History,
  Mic,
  MicOff,
  Plus,
  Send,
  ShieldAlert,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { getDishImage } from "@/lib/food-images";
import type { ContextualSuggestionBundle } from "@/lib/suggestions";
import type { CartSummary, ChatMessageTrace, OrderRecord, PublicUser } from "@/lib/types";
import { formatINR } from "@/lib/utils";
import AnimatedBurger from "./AnimatedBurger";
import MoodHeadline from "./MoodHeadline";
import OrderTrackerCard from "./OrderTrackerCard";
import RichText from "./RichText";

interface UIMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  traces?: ChatMessageTrace[];
  order?: OrderRecord;
  error?: boolean;
}

interface ChatPanelProps {
  user: PublicUser;
  suggestions: ContextualSuggestionBundle | null;
  safeDishes: {
    id: string;
    name: string;
    restaurant_name: string;
    cuisine: string;
    price: number;
    eta_minutes: number;
    veg_type: "veg" | "egg" | "nonveg";
  }[];
  onCartUpdated: (cart: CartSummary) => void;
  onOrderPlaced: (order: OrderRecord) => void;
  onQuickAdd?: (dishId: string, dishName: string) => Promise<void>;
  externalOrderToShow?: OrderRecord | null;
  externalPrompt?: { id: number; text: string } | null;
}

const QUICK_CHIPS = [
  { label: "make it two", prompt: "Make it two", bg: "bg-[#FFC521] text-[#11110F] -rotate-1" },
  { label: "no peanuts", prompt: "Keep it strictly free of peanuts", bg: "bg-[#FFFAF0] text-[#11110F] rotate-1" },
  { label: "kuch tasty dikhao", prompt: "Kuch tasty dikhao under my budget", bg: "bg-[#FF6500] text-[#FFFAF0] -rotate-1" },
  { label: "something milder", prompt: "Swap it for something less spicy", bg: "bg-[#5AC52F] text-[#11110F] rotate-1" },
];

function FssaiDot({ vegType }: { vegType: "veg" | "egg" | "nonveg" }) {
  if (vegType === "veg") return <span className="fssai-veg" title="Vegetarian" />;
  if (vegType === "egg") return <span className="fssai-egg" title="Contains egg" />;
  return <span className="fssai-nonveg" title="Non-vegetarian" />;
}

function humanToolLabel(toolName: string, blocked?: boolean, calling?: boolean): string {
  if (blocked) return "Skipped an unsafe or unavailable item";
  switch (toolName) {
    case "search_restaurants":
      return calling ? "Finding open kitchens near you..." : "Checked open kitchens";
    case "get_menu":
      return calling ? "Checking safe menu items..." : "Checked safe menu items";
    case "add_to_cart":
      return calling ? "Adding to your bag..." : "Added to your bag";
    case "update_cart_item":
      return calling ? "Updating quantity..." : "Updated quantity";
    case "remove_from_cart":
      return calling ? "Removing item..." : "Removed item";
    case "view_cart":
      return calling ? "Checking your bag..." : "Checked your bag";
    case "preview_order":
      return calling ? "Preparing order preview..." : "Ready to confirm";
    case "place_order":
      return calling ? "Placing your order..." : "Order confirmed!";
    case "track_order":
      return calling ? "Checking order status..." : "Status updated";
    case "cancel_order":
      return calling ? "Cancelling order..." : "Order cancelled";
    default:
      return calling ? "Working..." : "Done";
  }
}

function ActivityRow({ traces }: { traces: ChatMessageTrace[] }) {
  const [open, setOpen] = useState(false);
  const latest = traces[traces.length - 1];
  const anyCalling = traces.some((t) => t.status === "calling");
  const anyBlocked = traces.some((t) => t.blocked);

  return (
    <div className="rounded-2xl border-2 border-[#11110F] bg-[#F3EAD6] text-[11px] max-w-[90%] overflow-hidden shadow-[2px_2px_0_#11110F]">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full px-3.5 py-2 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#FFC521]/40 transition"
      >
        <span className="inline-flex items-center gap-2 font-bold text-[#11110F] truncate">
          {anyCalling ? (
            <span className="inline-flex items-end gap-[2px] h-3" aria-hidden="true">
              <span className="w-[3px] h-3 rounded-full bg-[#FF6500] typing-bar-1" />
              <span className="w-[3px] h-3 rounded-full bg-[#FFC521] typing-bar-2" />
              <span className="w-[3px] h-3 rounded-full bg-[#5AC52F] typing-bar-3" />
            </span>
          ) : anyBlocked ? (
            <ShieldAlert className="w-3.5 h-3.5 text-[#FE1701] shrink-0" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5 text-[#0F8A3B] shrink-0" />
          )}
          <span className="truncate">
            {humanToolLabel(latest.toolName, latest.blocked, latest.status === "calling")}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 shrink-0 font-mono-num text-[10px] font-bold text-[#5A5344]">
          {traces.length} {traces.length === 1 ? "step" : "steps"}
          {open ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        </span>
      </button>

      {open && (
        <div className="px-3.5 pb-2.5 pt-2 border-t-2 border-[#11110F]/20 space-y-2 max-h-48 overflow-auto bg-[#FFFAF0]">
          {traces.map((t, i) => (
            <div key={i} className="font-mono-num text-[10px] text-[#5A5344] space-y-0.5">
              <div className="flex items-center justify-between font-extrabold text-[#11110F]">
                <span>{t.toolName}</span>
                <span>{t.durationMs !== undefined ? `${t.durationMs}ms` : "..."}</span>
              </div>
              <pre className="whitespace-pre-wrap break-all opacity-80">
                {JSON.stringify(t.args)}
              </pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ChatPanel({
  user,
  suggestions,
  safeDishes,
  onCartUpdated,
  onOrderPlaced,
  onQuickAdd,
  externalOrderToShow,
  externalPrompt,
}: ChatPanelProps) {
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [statusText, setStatusText] = useState<string>("Checking open kitchens...");
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [slideIdx, setSlideIdx] = useState(0);
  const [listening, setListening] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastExternalPromptId = useRef<number | null>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  // Live elapsed timer while Genie is working so chat never feels frozen
  useEffect(() => {
    if (!streaming) {
      setElapsedSec(0);
      return;
    }
    const started = Date.now();
    const id = setInterval(() => {
      setElapsedSec(Math.round((Date.now() - started) / 100) / 10);
    }, 100);
    return () => clearInterval(id);
  }, [streaming]);

  // Calm one-by-one dish slideshow strip (auto-changes every 4.5s)
  useEffect(() => {
    if (safeDishes.length <= 1 || messages.length > 0) return;
    const id = setInterval(() => {
      setSlideIdx((i) => (i + 1) % Math.min(safeDishes.length, 8));
    }, 4500);
    return () => clearInterval(id);
  }, [safeDishes.length, messages.length]);

  useEffect(() => {
    if (!externalOrderToShow) return;
    setMessages((prev) => {
      if (prev.some((m) => m.order?.id === externalOrderToShow.id)) return prev;
      return [
        ...prev,
        {
          id: `ord-${externalOrderToShow.id}`,
          role: "assistant",
          content: `Order **${externalOrderToShow.id}** is confirmed! Follow it live below:`,
          order: externalOrderToShow,
        },
      ];
    });
  }, [externalOrderToShow]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, streaming]);

  useEffect(() => {
    if (!externalPrompt || externalPrompt.id === lastExternalPromptId.current) return;
    lastExternalPromptId.current = externalPrompt.id;
    void sendMessage(externalPrompt.text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalPrompt]);

  function speakText(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const cleaned = text.replace(/[*_`#]/g, "").slice(0, 450);
      const utter = new SpeechSynthesisUtterance(cleaned);
      utter.lang = "en-IN";
      utter.rate = 1.03;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore
    }
  }

  function toggleVoiceInput() {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      alert("Speech recognition works best in Chrome or Edge.");
      return;
    }
    const rec = new Rec();
    rec.lang = "en-IN";
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const transcript = ev.results[0]?.[0]?.transcript;
      if (transcript) setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  }

  async function sendMessage(textOverride?: string) {
    const text = (textOverride ?? input).trim();
    if (!text || streaming) return;
    setInput("");

    const userMsg: UIMessage = { id: `u-${Date.now()}`, role: "user", content: text };
    const assistantId = `a-${Date.now() + 1}`;
    const assistantMsg: UIMessage = { id: assistantId, role: "assistant", content: "", traces: [] };
    const history = [...messages, userMsg].map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setStreaming(true);

    let finalContent = "";
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
      });

      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() ?? "";

        for (const block of parts) {
          const line = block.trim();
          if (!line.startsWith("data:")) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;
          let evt: Record<string, unknown>;
          try {
            evt = JSON.parse(jsonStr);
          } catch {
            continue;
          }

          if (evt.type === "status" && typeof evt.text === "string") {
            setStatusText(evt.text);
          } else if (evt.type === "text-delta" && typeof evt.delta === "string") {
            finalContent += evt.delta;
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, content: finalContent } : m))
            );
          } else if (evt.type === "tool" && evt.trace) {
            const incoming = evt.trace as ChatMessageTrace;
            setStatusText(
              humanToolLabel(incoming.toolName, incoming.blocked, incoming.status === "calling")
            );
            setMessages((prev) =>
              prev.map((m) => {
                if (m.id !== assistantId) return m;
                const traces = [...(m.traces ?? [])];
                if (incoming.status === "calling") traces.push(incoming);
                else {
                  const idx = [...traces]
                    .reverse()
                    .findIndex((t) => t.toolName === incoming.toolName && t.status === "calling");
                  if (idx !== -1) traces[traces.length - 1 - idx] = incoming;
                  else traces.push(incoming);
                }
                return { ...m, traces };
              })
            );
          } else if (evt.type === "cart" && evt.cart) {
            onCartUpdated(evt.cart as CartSummary);
          } else if (evt.type === "order" && evt.order) {
            const ord = evt.order as OrderRecord;
            onOrderPlaced(ord);
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, order: ord } : m))
            );
          } else if (evt.type === "error") {
            const errText = String(evt.message ?? "Could not complete that request.");
            finalContent = errText;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: errText, error: true } : m
              )
            );
          }
        }
      }

      if (autoSpeak && finalContent) speakText(finalContent);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Network error";
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, content: `Oops, hit a quick snag: ${msg}`, error: true }
            : m
        )
      );
    } finally {
      setStreaming(false);
    }
  }

  // Pick two DISTINCT safe dish photos for the MOOD headline
  const moodFirst = safeDishes[0];
  const moodSecond =
    safeDishes.find(
      (d) =>
        moodFirst &&
        getDishImage(d.name, d.cuisine) !== getDishImage(moodFirst.name, moodFirst.cuisine)
    ) ?? safeDishes[1];

  return (
    <div className="h-full flex flex-col rounded-3xl bg-[#FFFFFF] comic-heavy comic-shadow overflow-hidden">
      {/* Playful Pep Pals Chat Header */}
      <div className="px-4 sm:px-5 py-3 border-b-[3px] border-[#11110F] bg-[#FFFAF0] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-full bg-[#FF6500] comic-border text-[#FFFAF0] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base text-[#11110F] leading-none">
              Genie <span className="font-hand text-lg text-[#FF6500] font-bold">your buddy</span>
            </h2>
            <p className="text-[11px] font-bold text-[#5A5344] truncate mt-0.5 capitalize">
              {user.city} · {user.diet}
              {user.allergens.length > 0 ? ` · no ${user.allergens.join(", ")}` : ""} · max ₹{user.default_budget}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {suggestions && (
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFC521] border-2 border-[#11110F] text-[11px] font-extrabold text-[#11110F]">
              <CloudSun className="w-3.5 h-3.5" />
              {suggestions.weather.temperature_c}°C · {suggestions.meal_slot}
            </span>
          )}
          <button
            type="button"
            onClick={() => setAutoSpeak((v) => !v)}
            aria-label={autoSpeak ? "Turn voice replies off" : "Turn voice replies on"}
            className={`p-2 rounded-full border-2 border-[#11110F] transition cursor-pointer ${
              autoSpeak
                ? "bg-[#5AC52F] text-[#11110F]"
                : "bg-[#FFFAF0] text-[#11110F] hover:bg-[#FFC521]"
            }`}
          >
            {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Stage */}
      <div
        ref={scrollRef}
        aria-live="polite"
        className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-5 space-y-5 bg-[#FFFAF0]"
      >
        {messages.length === 0 ? (
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Pep Pals Sun-Orange Hero Banner */}
            <div className="relative rounded-3xl overflow-hidden bg-[#FF6500] comic-heavy comic-shadow p-5 grid sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-7 space-y-2.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFAF0] border-2 border-[#11110F] text-xs font-extrabold text-[#11110F] shadow-[2px_2px_0_#11110F]">
                  <Flame className="w-3.5 h-3.5 text-[#FE1701]" />
                  {suggestions?.greeting ?? `Hey ${user.name.split(" ")[0]}!`}
                </span>

                <MoodHeadline
                  onPickPlate={(p) => void sendMessage(p)}
                  leftImage={
                    moodFirst
                      ? getDishImage(moodFirst.name, moodFirst.cuisine)
                      : "/images/north-indian.jpg"
                  }
                  rightImage={
                    moodSecond
                      ? getDishImage(moodSecond.name, moodSecond.cuisine)
                      : "/images/south-indian.jpg"
                  }
                  leftAlt={moodFirst?.name ?? "Signature dish"}
                  rightAlt={moodSecond?.name ?? "Popular dish"}
                  leftPrompt={
                    moodFirst
                      ? `Order ${moodFirst.name} from ${moodFirst.restaurant_name}`
                      : "Suggest a safe dish under my budget"
                  }
                  rightPrompt={
                    moodSecond
                      ? `Order ${moodSecond.name} from ${moodSecond.restaurant_name}`
                      : "Show a fast-arriving safe meal under my budget"
                  }
                />

                <p className="text-xs sm:text-sm font-bold text-[#11110F] leading-relaxed">
                  {suggestions?.mood_hint ?? `Safe ${user.diet} picks in ${user.city} ready to drop in your bag.`}
                </p>
              </div>
              <div className="sm:col-span-5 flex justify-center">
                <AnimatedBurger size="md" interactive showCaption />
              </div>
            </div>

            {/* Compact Craving Prompts (full visual dish slideshow lives beside Chat on desktop!) */}
            <div className="space-y-2.5">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#5A5344]">
                Try asking Genie
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {[
                  { text: `Something spicy under ₹${Math.min(350, user.default_budget)}`, tag: "Fast & spicy" },
                  { text: `Show safe ${user.diet} combos arriving under 30 mins`, tag: "Quick ETA" },
                  { text: "Kuch cheesy aur tasty dikhao", tag: "Hinglish" },
                  { text: "Best comfort meal for right now", tag: "Mood pick" },
                ].map((idea) => (
                  <button
                    key={idea.text}
                    type="button"
                    onClick={() => void sendMessage(idea.text)}
                    className="p-3 rounded-2xl bg-[#FFFFFF] hover:bg-[#FFC521] comic-border comic-shadow-sm text-left cursor-pointer transition hover:-translate-y-0.5 flex items-center justify-between gap-2"
                  >
                    <span className="text-xs font-extrabold text-[#11110F] leading-snug">
                      &ldquo;{idea.text}&rdquo;
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#FFFAF0] border-2 border-[#11110F] text-[9px] font-extrabold uppercase shrink-0">
                      {idea.tag}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Compact, clean one-by-one Featured Dish Slideshow Strip */}
            {safeDishes.length > 0 && (() => {
              const slides = safeDishes.slice(0, 8);
              const dish = slides[slideIdx % slides.length];
              return (
                <div className="rounded-3xl bg-[#FFFFFF] comic-border comic-shadow-sm p-3 sm:p-4 flex items-center gap-3.5 sm:gap-4">
                  <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-2 border-[#11110F] shrink-0">
                    <img
                      src={getDishImage(dish.name, dish.cuisine)}
                      alt={dish.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded-full bg-[#FFC521] border border-[#11110F] font-mono-num text-[10px] font-extrabold text-[#11110F]">
                      {formatINR(dish.price)}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#FF6500]">
                        <FssaiDot vegType={dish.veg_type} />
                        {dish.cuisine} · {dish.eta_minutes}m
                      </span>
                      <span className="font-mono-num text-[10px] font-bold text-[#5A5344]">
                        {(slideIdx % slides.length) + 1} / {slides.length}
                      </span>
                    </div>

                    <h3 className="font-display text-base sm:text-lg leading-snug text-[#11110F] line-clamp-2">
                      {dish.name}
                    </h3>
                    <p className="text-[11px] font-semibold text-[#5A5344] truncate">
                      {dish.restaurant_name}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          onQuickAdd
                            ? void onQuickAdd(dish.id, dish.name)
                            : void sendMessage(`Order ${dish.name} from ${dish.restaurant_name}`)
                        }
                        className="pal-btn px-3.5 py-1 rounded-full bg-[#E23744] text-[#FFFAF0] text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3 stroke-[3]" /> ADD · {formatINR(dish.price)}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void sendMessage(`Tell me about ${dish.name} from ${dish.restaurant_name}`)
                        }
                        className="px-3 py-1 rounded-full bg-[#F3EAD6] hover:bg-[#FFC521] border-2 border-[#11110F] text-[11px] font-extrabold text-[#11110F] cursor-pointer"
                      >
                        Ask Genie
                      </button>
                      {slides.length > 1 && (
                        <div className="ml-auto inline-flex items-center gap-1">
                          <button
                            type="button"
                            aria-label="Previous dish"
                            onClick={() =>
                              setSlideIdx((i) => (i - 1 + slides.length) % slides.length)
                            }
                            className="p-1 rounded-full bg-[#FFFAF0] hover:bg-[#FFC521] border-2 border-[#11110F] cursor-pointer"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Next dish"
                            onClick={() => setSlideIdx((i) => (i + 1) % slides.length)}
                            className="p-1 rounded-full bg-[#FFFAF0] hover:bg-[#FFC521] border-2 border-[#11110F] cursor-pointer"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {suggestions && suggestions.usuals.usuals.filter((u) => u.safe_for_user).length > 0 && (
              <div className="p-4 rounded-2xl bg-[#FFC521]/35 comic-border">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#11110F] flex items-center gap-1.5 mb-2.5">
                  <History className="w-3.5 h-3.5 text-[#FF6500]" /> Order your usual again
                </div>
                <div className="flex flex-wrap gap-2">
                  {suggestions.usuals.usuals
                    .filter((u) => u.safe_for_user)
                    .slice(0, 3)
                    .map((u) => (
                      <button
                        key={u.dish_id}
                        type="button"
                        onClick={() =>
                          void sendMessage(`Order my usual ${u.dish_name} from ${u.restaurant_name}`)
                        }
                        className="pal-btn px-3.5 py-1.5 rounded-full bg-[#FFFAF0] hover:bg-[#FFC521] text-[#11110F] text-xs font-extrabold cursor-pointer"
                      >
                        {u.dish_name} · {formatINR(u.price)}
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"} gap-2`}
            >
              {m.traces && m.traces.length > 0 && <ActivityRow traces={m.traces} />}

              {m.role === "user" ? (
                <div className="max-w-[85%] px-4 py-2.5 rounded-2xl rounded-br-sm bg-[#FFC521] comic-border comic-shadow-sm text-[#11110F] text-sm font-extrabold">
                  {m.content}
                </div>
              ) : (
                <div
                  className={`max-w-[90%] px-4 py-3 rounded-2xl rounded-bl-sm comic-border comic-shadow-sm text-sm ${
                    m.error ? "bg-[#FFE5E5] text-[#B31924]" : "bg-[#FFFFFF] text-[#11110F]"
                  }`}
                >
                  {m.content ? (
                    <RichText text={m.content} />
                  ) : (
                    <div className="flex items-center gap-2.5 py-0.5" aria-label="Genie is working">
                      <div className="flex items-end gap-1 h-4">
                        <span className="w-1.5 h-3.5 rounded-full bg-[#FF6500] typing-bar-1" />
                        <span className="w-1.5 h-3.5 rounded-full bg-[#FFC521] typing-bar-2" />
                        <span className="w-1.5 h-3.5 rounded-full bg-[#5AC52F] typing-bar-3" />
                      </div>
                      <span className="text-xs font-bold text-[#5A5344]">
                        {statusText}
                        <span className="font-mono-num ml-1.5 text-[#FF6500]">
                          {elapsedSec.toFixed(1)}s
                        </span>
                      </span>
                    </div>
                  )}
                </div>
              )}

              {m.order && (
                <div className="w-full max-w-lg mt-2">
                  <OrderTrackerCard initialOrder={m.order} compact />
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Playful Tilted Quick-Reply Sticker Chips */}
      <div className="px-4 py-2.5 border-t-[3px] border-[#11110F] bg-[#F3EAD6] flex items-center gap-2 overflow-x-auto shrink-0">
        {QUICK_CHIPS.map((c) => (
          <button
            key={c.label}
            type="button"
            disabled={streaming}
            onClick={() => void sendMessage(c.prompt)}
            className={`px-3.5 py-1.5 rounded-full border-2 border-[#11110F] shadow-[2px_2px_0_#11110F] text-xs font-extrabold whitespace-nowrap cursor-pointer transition hover:-translate-y-0.5 hover:rotate-0 disabled:opacity-50 ${c.bg}`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Rounded Input Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage();
        }}
        className="p-3 bg-[#FFFFFF] border-t-[3px] border-[#11110F] shrink-0"
      >
        <div className="flex items-center gap-2 rounded-full bg-[#FFFAF0] border-[3px] border-[#11110F] px-2 py-1.5 shadow-[3px_3px_0_#11110F]">
          <button
            type="button"
            onClick={toggleVoiceInput}
            aria-label={listening ? "Stop voice input" : "Start voice input"}
            className={`p-2 rounded-full border-2 transition cursor-pointer shrink-0 ${
              listening
                ? "bg-[#FE1701] text-[#FFFAF0] border-[#11110F]"
                : "bg-transparent border-transparent text-[#11110F] hover:bg-[#FFC521]"
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-label="Ask Genie what you want to eat"
            placeholder={
              listening
                ? "Listening... speak your craving"
                : `Order in ${user.city} ("spicy veg under ₹300", "make it two", "kuch tasty dikhao")`
            }
            className="flex-1 bg-transparent text-sm font-semibold text-[#11110F] focus:outline-none placeholder:text-[#8A806E]"
          />

          <button
            type="submit"
            disabled={!input.trim() || streaming}
            aria-label="Send message"
            className="pal-btn px-4 py-2 rounded-full bg-[#FF6500] text-[#FFFAF0] font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>
      </form>
    </div>
  );
}
