"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckSquare,
  ChevronDown,
  ChevronRight,
  CloudSun,
  Flame,
  History,
  Mic,
  MicOff,
  Send,
  ShieldAlert,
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
  externalOrderToShow?: OrderRecord | null;
  externalPrompt?: { id: number; text: string } | null;
}

const STICKER_QUICK_REPLIES = [
  { label: "make it two", prompt: "Make it two", bg: "bg-[#FFD60A] text-[#0A0A0A]" },
  { label: "no peanuts", prompt: "Keep it strictly free of peanuts", bg: "bg-[#FFF4E0] text-[#0A0A0A]" },
  { label: "kuch tasty dikhao", prompt: "Kuch tasty dikhao under my budget", bg: "bg-[#FF4D12] text-[#0A0A0A]" },
  { label: "something milder", prompt: "Swap it for something less spicy", bg: "bg-[#C8FF00] text-[#0A0A0A]" },
];

function humanToolLabel(toolName: string, blocked?: boolean, calling?: boolean): string {
  if (blocked) return "Blocked an unsafe or unavailable item";
  switch (toolName) {
    case "search_restaurants":
      return calling ? "Scanning open kitchens in your city..." : "Checked open kitchens";
    case "get_menu":
      return calling ? "Checking safe menu items..." : "Verified safe menu items";
    case "add_to_cart":
      return calling ? "Snapping dish to bag..." : "Snapped dish to bag";
    case "update_cart_item":
      return calling ? "Updating quantity..." : "Updated quantity";
    case "remove_from_cart":
      return calling ? "Removing dish..." : "Removed dish";
    case "view_cart":
      return calling ? "Checking your bag..." : "Checked your bag";
    case "preview_order":
      return calling ? "Rolling final cut summary..." : "Ready for final cut";
    case "place_order":
      return calling ? "Locking in your order..." : "Order confirmed";
    case "track_order":
      return calling ? "Pulling live reel..." : "Live reel updated";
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
    <div className="border border-[#2A3136] bg-[#0A0A0A] text-[11px] max-w-[92%]">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full px-3 py-1.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#12171A]"
      >
        <span className="inline-flex items-center gap-2 font-mono-num text-[#FFF4E0] truncate">
          {anyCalling ? (
            <span className="inline-flex items-end gap-[2px] h-3" aria-hidden="true">
              <span className="w-[3px] h-3 bg-[#FFD60A] typing-bar-1" />
              <span className="w-[3px] h-3 bg-[#FF4D12] typing-bar-2" />
              <span className="w-[3px] h-3 bg-[#C8FF00] typing-bar-3" />
            </span>
          ) : anyBlocked ? (
            <ShieldAlert className="w-3.5 h-3.5 text-[#FF4D12] shrink-0" />
          ) : (
            <CheckSquare className="w-3.5 h-3.5 text-[#C8FF00] shrink-0" />
          )}
          <span className="truncate">
            {humanToolLabel(latest.toolName, latest.blocked, latest.status === "calling")}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 shrink-0 font-mono-num text-[10px] text-[#D1C4AC]">
          {traces.length} {traces.length === 1 ? "step" : "steps"}
          {open ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        </span>
      </button>

      {open && (
        <div className="px-3 pb-2.5 pt-2 border-t border-[#2A3136] space-y-2 max-h-48 overflow-auto bg-[#07090A]">
          {traces.map((t, i) => (
            <div key={i} className="font-mono-num text-[10px] text-[#D1C4AC] space-y-0.5">
              <div className="flex items-center justify-between font-bold text-[#FFD60A]">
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
  externalOrderToShow,
  externalPrompt,
}: ChatPanelProps) {
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [listening, setListening] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastExternalPromptId = useRef<number | null>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    if (!externalOrderToShow) return;
    setMessages((prev) => {
      if (prev.some((m) => m.order?.id === externalOrderToShow.id)) return prev;
      return [
        ...prev,
        {
          id: `ord-${externalOrderToShow.id}`,
          role: "assistant",
          content: `Order **${externalOrderToShow.id}** locked in. Live reel rolling below:`,
          order: externalOrderToShow,
        },
      ];
    });
  }, [externalOrderToShow]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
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
      // ignore TTS errors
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
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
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
    const assistantMsg: UIMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      traces: [],
    };
    const history = [...messages, userMsg].map((m) => ({
      role: m.role,
      content: m.content,
    }));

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

          if (evt.type === "text-delta" && typeof evt.delta === "string") {
            finalContent += evt.delta;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: finalContent } : m
              )
            );
          } else if (evt.type === "tool" && evt.trace) {
            const incoming = evt.trace as ChatMessageTrace;
            setMessages((prev) =>
              prev.map((m) => {
                if (m.id !== assistantId) return m;
                const traces = [...(m.traces ?? [])];
                if (incoming.status === "calling") {
                  traces.push(incoming);
                } else {
                  const idx = [...traces]
                    .reverse()
                    .findIndex(
                      (t) => t.toolName === incoming.toolName && t.status === "calling"
                    );
                  if (idx !== -1) {
                    traces[traces.length - 1 - idx] = incoming;
                  } else {
                    traces.push(incoming);
                  }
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
            const errText = String(evt.message ?? "scene not found. try a different craving.");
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
            ? { ...m, content: `scene not found. try a different craving. (${msg})`, error: true }
            : m
        )
      );
    } finally {
      setStreaming(false);
    }
  }

  return (
    <div className="h-full flex flex-col bg-[#12171A] border-2 border-[#2A3136] shadow-hard overflow-hidden">
      {/* Sharp Header Bar */}
      <div className="px-4 py-3 border-b-2 border-[#2A3136] bg-[#0A0A0A] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-mono-num text-[10px] font-bold uppercase px-2 py-1 bg-[#FF4D12] text-[#0A0A0A] shrink-0">
            live
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-xl text-[#FFF4E0] leading-none">
              DIRECTOR&apos;S LINE
            </h2>
            <p className="text-[11px] text-[#D1C4AC] truncate">
              {user.city} · {user.diet}
              {user.allergens.length > 0 ? ` · no ${user.allergens.join(", ")}` : ""} · max ₹{user.default_budget}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {suggestions && (
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#12171A] border border-[#2A3136] font-mono-num text-[11px] font-bold text-[#FFD60A]">
              <CloudSun className="w-3.5 h-3.5 text-[#C8FF00]" />
              {suggestions.weather.temperature_c}°C · {suggestions.meal_slot}
            </span>
          )}
          <button
            type="button"
            onClick={() => setAutoSpeak((v) => !v)}
            aria-label={autoSpeak ? "Turn voice replies off" : "Turn voice replies on"}
            className={`p-2 border-2 transition cursor-pointer ${
              autoSpeak
                ? "bg-[#FFD60A] text-[#0A0A0A] border-[#0A0A0A]"
                : "bg-[#12171A] text-[#FFF4E0] border-[#2A3136] hover:border-[#FFD60A]"
            }`}
          >
            {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Scrollable Stage */}
      <div
        ref={scrollRef}
        aria-live="polite"
        className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 py-4 space-y-4"
      >
        {messages.length === 0 ? (
          <div className="max-w-4xl mx-auto space-y-5">
            {/* Chapter Hero Banner (burger sits cleanly inside — NEVER overlaps chat input!) */}
            <div className="bg-[#072128] border-2 border-[#FFD60A] shadow-hard p-5 grid sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-7 space-y-3">
                <span className="font-mono-num text-[10px] font-bold uppercase px-2 py-0.5 bg-[#FFD60A] text-[#0A0A0A] inline-block">
                  CH.01 — {suggestions?.meal_slot ?? "NOW SHOWING"}
                </span>
                <MoodHeadline
                  onPickPlate={(p) => void sendMessage(p)}
                  leftImage={safeDishes[0] ? getDishImage(safeDishes[0].name, safeDishes[0].cuisine) : "/images/south-indian.jpg"}
                  rightImage={safeDishes[1] ? getDishImage(safeDishes[1].name, safeDishes[1].cuisine) : "/images/healthy.jpg"}
                  leftAlt={safeDishes[0]?.name ?? "Safe pick"}
                  rightAlt={safeDishes[1]?.name ?? "Fresh pick"}
                  leftPrompt={
                    safeDishes[0]
                      ? `Order ${safeDishes[0].name} from ${safeDishes[0].restaurant_name}`
                      : "Suggest a safe dish under my budget"
                  }
                  rightPrompt={
                    safeDishes[1]
                      ? `Order ${safeDishes[1].name} from ${safeDishes[1].restaurant_name}`
                      : "Show a fast-arriving safe meal under my budget"
                  }
                />
                <p className="text-xs text-[#D1C4AC] leading-relaxed">
                  {suggestions?.mood_hint ?? `Only ${user.diet}-safe kitchens in ${user.city}.`}
                </p>
              </div>
              <div className="sm:col-span-5 flex justify-center">
                <AnimatedBurger size="md" interactive showCaption />
              </div>
            </div>

            {/* Real City + Diet Filtered Poster Grid (zero hardcoded non-veg traps!) */}
            {safeDishes.length > 0 ? (
              <div>
                <div className="flex items-center justify-between mb-2 border-b border-[#2A3136] pb-1.5">
                  <span className="font-mono-num text-xs font-bold uppercase text-[#FFD60A]">
                    Safe in {user.city} · under ₹{user.default_budget}
                  </span>
                  <span className="font-mono-num text-[10px] font-bold uppercase text-[#C8FF00]">
                    {user.diet} verified
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {safeDishes.slice(0, 6).map((dish) => (
                    <button
                      key={dish.id}
                      type="button"
                      onClick={() =>
                        void sendMessage(`Order ${dish.name} from ${dish.restaurant_name}`)
                      }
                      className="group bg-[#0A0A0A] border-2 border-[#2A3136] hover:border-[#FFD60A] shadow-hard cut-corner overflow-hidden text-left cursor-pointer transition hover:-translate-y-0.5 flex flex-col"
                    >
                      <div className="relative h-28 w-full overflow-hidden">
                        <img
                          src={getDishImage(dish.name, dish.cuisine)}
                          alt={dish.name}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:poster-loop-active"
                        />
                        <span className="absolute top-0 left-0 px-2 py-0.5 bg-[#0A0A0A] text-[#FFF4E0] border-r border-b border-[#FFD60A] font-mono-num text-[10px] font-bold uppercase">
                          {dish.cuisine}
                        </span>
                        <span className="ticket-notch absolute bottom-1.5 right-1.5 px-2.5 py-0.5 bg-[#FFD60A] text-[#0A0A0A] font-mono-num text-[11px] font-bold">
                          {formatINR(dish.price)}
                        </span>
                      </div>
                      <div className="p-2.5 flex-1 flex flex-col justify-between">
                        <div className="font-display text-base leading-tight text-[#FFF4E0] line-clamp-2">
                          {dish.name}
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-mono-num mt-1.5">
                          <span className="text-[#D1C4AC] truncate">{dish.restaurant_name}</span>
                          <span className="text-[#C8FF00] font-bold shrink-0 ml-1">
                            {dish.eta_minutes}m
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-6 bg-[#0A0A0A] border-2 border-[#FF4D12] shadow-hard-orange text-center">
                <p className="font-display text-xl text-[#FFD60A]">
                  scene not found. try a different craving.
                </p>
                <p className="text-xs text-[#D1C4AC] mt-1">
                  Try increasing your budget in Profile or asking Genie for the closest safe option in {user.city}.
                </p>
              </div>
            )}

            {suggestions && suggestions.usuals.usuals.length > 0 && (
              <div className="p-3.5 bg-[#0A0A0A] border-2 border-[#2A3136]">
                <div className="font-mono-num text-[11px] font-bold uppercase text-[#C8FF00] flex items-center gap-1.5 mb-2">
                  <History className="w-3.5 h-3.5" /> Your usuals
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
                        className="px-3 py-1.5 bg-[#12171A] hover:bg-[#FFD60A] text-[#FFF4E0] hover:text-[#0A0A0A] border-2 border-[#2A3136] text-xs font-bold cursor-pointer"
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
              className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"} gap-1.5`}
            >
              {m.traces && m.traces.length > 0 && <ActivityRow traces={m.traces} />}

              {m.role === "user" ? (
                <div className="max-w-[85%] px-4 py-2.5 bg-[#FFD60A] text-[#0A0A0A] border-2 border-[#0A0A0A] shadow-hard text-sm font-bold">
                  {m.content}
                </div>
              ) : (
                /* Scene 5: Lower-third subtitle bar with rendered Markdown! */
                <div
                  className={`max-w-[92%] px-4 py-3 border-l-4 shadow-hard text-sm ${
                    m.error
                      ? "bg-[#2B0C0C] border-[#FF2D2D] text-[#FFD6D6] animate-camera-shake"
                      : "bg-[#0A0A0A] border-[#FF4D12] text-[#FFF4E0]"
                  }`}
                >
                  {m.content ? (
                    <RichText text={m.content} />
                  ) : (
                    /* Three animated typing bars */
                    <div className="flex items-end gap-1.5 h-5 py-0.5" aria-label="Genie is typing">
                      <span className="w-1.5 h-4 bg-[#FFD60A] typing-bar-1" />
                      <span className="w-1.5 h-4 bg-[#FF4D12] typing-bar-2" />
                      <span className="w-1.5 h-4 bg-[#C8FF00] typing-bar-3" />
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

      {/* Rectangular Sticker Quick Replies */}
      <div className="px-3.5 py-2 border-t border-[#2A3136] bg-[#07090A] flex items-center gap-2 overflow-x-auto shrink-0">
        {STICKER_QUICK_REPLIES.map((s) => (
          <button
            key={s.label}
            type="button"
            disabled={streaming}
            onClick={() => void sendMessage(s.prompt)}
            className={`px-2.5 py-1 text-[11px] font-bold lowercase border-2 border-[#0A0A0A] shadow-hard whitespace-nowrap cursor-pointer transition hover:-translate-y-0.5 disabled:opacity-50 ${s.bg}`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Sharp Input Composer (never overlapped by any floating widget!) */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage();
        }}
        className="p-3 border-t-2 border-[#2A3136] bg-[#0A0A0A] shrink-0"
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleVoiceInput}
            aria-label={listening ? "Stop voice input" : "Start voice input"}
            className={`p-2.5 border-2 transition cursor-pointer shrink-0 ${
              listening
                ? "bg-[#FFD60A] text-[#0A0A0A] border-[#0A0A0A]"
                : "bg-[#12171A] text-[#FFF4E0] border-[#2A3136] hover:border-[#FFD60A]"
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
            className="flex-1 px-3.5 py-2.5 bg-[#12171A] border-2 border-[#2A3136] focus:border-[#FFD60A] text-sm text-[#FFF4E0] placeholder:text-[#7D888F]"
          />

          <button
            type="submit"
            disabled={!input.trim() || streaming}
            aria-label="Send message"
            className="px-4 py-2.5 bg-[#FF4D12] hover:bg-[#FFD60A] text-[#0A0A0A] font-bold text-xs btn-hard inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>
      </form>
    </div>
  );
}
