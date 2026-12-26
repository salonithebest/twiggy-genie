"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CloudSun,
  Flame,
  History,
  Loader2,
  Mic,
  MicOff,
  Send,
  ShieldAlert,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { ALL_FOOD_GALLERY } from "@/lib/food-images";
import type { ContextualSuggestionBundle } from "@/lib/suggestions";
import type { CartSummary, ChatMessageTrace, OrderRecord, PublicUser } from "@/lib/types";
import AnimatedBurger from "./AnimatedBurger";
import OrderTrackerCard from "./OrderTrackerCard";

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
  onCartUpdated: (cart: CartSummary) => void;
  onOrderPlaced: (order: OrderRecord) => void;
  externalOrderToShow?: OrderRecord | null;
  externalPrompt?: { id: number; text: string } | null;
}

/**
 * Customer-friendly label mapping so real users see warm food-app language,
 * while reviewers can still expand "Details" to inspect the exact tool trace.
 */
function humanToolLabel(toolName: string, blocked?: boolean, calling?: boolean): string {
  if (blocked) return "Skipped an unsafe or unavailable item";
  switch (toolName) {
    case "search_restaurants":
      return calling ? "Finding top kitchens near you..." : "Checked open kitchens near you";
    case "get_menu":
      return calling ? "Reading the fresh menu..." : "Checked dish prices & ingredients";
    case "add_to_cart":
      return calling ? "Adding to your bag..." : "Added to your bag";
    case "update_cart_item":
      return calling ? "Updating quantity..." : "Updated your bag";
    case "remove_from_cart":
      return calling ? "Removing item..." : "Removed from bag";
    case "clear_cart":
      return calling ? "Clearing bag..." : "Cleared bag";
    case "view_cart":
      return calling ? "Checking your bag..." : "Checked your bag";
    case "preview_order":
      return calling ? "Calculating final total & ETA..." : "Ready for your confirmation";
    case "place_order":
      return calling ? "Placing your order..." : "Order placed!";
    case "track_order":
      return calling ? "Checking live order status..." : "Live status updated";
    case "cancel_order":
      return calling ? "Cancelling order..." : "Order cancelled";
    case "get_profile":
      return calling ? "Checking your preferences..." : "Checked your preferences";
    case "get_recommendations":
      return calling ? "Picking dishes for the weather..." : "Picked weather-matched cravings";
    default:
      return calling ? "Working on your request..." : "Done";
  }
}

function ActivityRow({ traces }: { traces: ChatMessageTrace[] }) {
  const [open, setOpen] = useState(false);
  const latest = traces[traces.length - 1];
  const anyCalling = traces.some((t) => t.status === "calling");
  const anyBlocked = traces.some((t) => t.blocked);

  return (
    <div className="rounded-2xl border border-[#262E26] bg-[#161A16] overflow-hidden text-[11px] max-w-[90%]">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full px-3 py-1.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[#1E241E] transition"
      >
        <span className="inline-flex items-center gap-1.5 font-bold text-[#C8D4CA] truncate">
          {anyCalling ? (
            <Loader2 className="w-3 h-3 animate-spin text-[#FFC900] shrink-0" />
          ) : anyBlocked ? (
            <ShieldAlert className="w-3 h-3 text-[#FF5E1A] shrink-0" />
          ) : (
            <CheckCircle2 className="w-3 h-3 text-[#00C853] shrink-0" />
          )}
          <span className="truncate">
            {humanToolLabel(latest.toolName, latest.blocked, latest.status === "calling")}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 shrink-0 text-[10px] text-[#7F8C82] font-semibold">
          {traces.length} step{traces.length === 1 ? "" : "s"}
          {open ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        </span>
      </button>

      {open && (
        <div className="px-3 pb-2.5 pt-1.5 border-t border-[#232A23] space-y-2 max-h-56 overflow-auto bg-[#0E110E]">
          {traces.map((t, i) => (
            <div key={i} className="text-[10px] font-mono text-[#A8B5AB] space-y-0.5">
              <div className="flex items-center justify-between font-bold text-[#FFC900]">
                <span>{t.toolName}</span>
                <span>{t.durationMs !== undefined ? `${t.durationMs}ms` : "..."}</span>
              </div>
              <pre className="whitespace-pre-wrap break-all opacity-75">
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
          content: `Boom! Order **${externalOrderToShow.id}** is locked in. Track it live right here:`,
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

    const userMsg: UIMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
    };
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

      if (!res.ok || !res.body) {
        throw new Error(`HTTP ${res.status}`);
      }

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
                    const realIdx = traces.length - 1 - idx;
                    traces[realIdx] = incoming;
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
            const errText = String(evt.message ?? "Something went wrong.");
            finalContent = errText;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: errText, error: true } : m
              )
            );
          }
        }
      }

      if (autoSpeak && finalContent) {
        speakText(finalContent);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Network error";
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, content: `Oops, couldn't reach Twiggy right now: ${msg}`, error: true }
            : m
        )
      );
    } finally {
      setStreaming(false);
    }
  }

  return (
    <div className="h-full flex flex-col bg-[#141714] border-2 border-[#262D26] rounded-[28px] overflow-hidden chunky-card">
      {/* Friendly customer-first header (NO tech jargon!) */}
      <div className="px-5 py-3 border-b-2 border-[#222822] flex items-center justify-between gap-2 shrink-0 bg-[#101310]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#FFC900] text-[#0B0D0B] border-2 border-[#0B0D0B] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base font-extrabold text-[#FFF7E6] leading-none">
              Genie
            </h2>
            <p className="text-[11px] text-[#95A498] font-medium truncate mt-0.5">
              Tell me your craving · English, Hinglish or Voice
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {suggestions && (
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1B211B] border border-[#2C352C] text-[11px] font-extrabold text-[#FFC900]">
              <CloudSun className="w-3.5 h-3.5 text-[#00C853]" />
              {suggestions.weather.emoji} {suggestions.weather.temperature_c}°C ·{" "}
              {suggestions.meal_slot}
            </span>
          )}
          <button
            type="button"
            onClick={() => setAutoSpeak((v) => !v)}
            title={autoSpeak ? "Voice reply ON" : "Voice reply OFF"}
            className={`p-2 rounded-xl border-2 transition cursor-pointer ${
              autoSpeak
                ? "bg-[#FFC900] text-[#0B0D0B] border-[#0B0D0B]"
                : "bg-[#1A1F1A] text-[#A3B0A6] border-[#2C352C] hover:text-[#FFF7E6]"
            }`}
          >
            {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main scroll area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
        {messages.length === 0 ? (
          <div className="max-w-3xl mx-auto space-y-5">
            {/* Chunky Dark Hero Banner with Self-Assembling Cheesy Burger */}
            <div className="relative rounded-[28px] overflow-hidden bg-gradient-to-br from-[#1B2016] via-[#131712] to-[#24160F] border-2 border-[#FFC900]/40 p-5 sm:p-6">
              <div className="grid sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-7 space-y-2.5">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF5E1A] text-[#0B0D0B] text-[11px] font-black">
                    <Flame className="w-3.5 h-3.5" />
                    {suggestions?.greeting ?? `Hey ${user.name.split(" ")[0]}!`}
                  </div>
                  <h3 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.02] text-[#FFF7E6]">
                    Hunger called<span className="text-[#FFC900]">.</span>
                    <br />
                    <span className="text-[#FFC900]">Answer hot.</span>
                  </h3>
                  <p className="text-xs text-[#C6D1C8] leading-relaxed font-medium">
                    {suggestions?.mood_hint ??
                      `Fresh picks in ${user.city} · tailored for ${user.diet}${
                        user.allergens.length ? ` · skips ${user.allergens.join(", ")}` : ""
                      }.`}
                  </p>
                </div>
                <div className="sm:col-span-5 flex justify-center">
                  <AnimatedBurger size="md" interactive showCaption />
                </div>
              </div>
            </div>

            {/* Yummy Photo Craving Grid */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="font-display text-sm font-extrabold uppercase tracking-wider text-[#FFC900]">
                  🔥 Trending Cravings
                </span>
                <span className="text-[11px] font-bold text-[#00C853]">
                  Tap any card to order
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {ALL_FOOD_GALLERY.map((dish) => (
                  <button
                    key={dish.title}
                    type="button"
                    onClick={() => sendMessage(dish.prompt)}
                    className="group relative rounded-[22px] overflow-hidden border-2 border-[#2A312A] hover:border-[#FFC900] bg-[#0B0D0B] text-left chunky-btn cursor-pointer"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden">
                      <img
                        src={dish.src}
                        alt={dish.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D0B] via-[#0B0D0B]/20 to-transparent" />
                    <span className="absolute top-2 right-2 px-2.5 py-0.5 rounded-full bg-[#FFC900] text-[#0B0D0B] text-[10px] font-black border border-[#0B0D0B]">
                      {dish.priceHint}
                    </span>
                    <div className="absolute bottom-2.5 left-3 right-3">
                      <div className="text-[9px] font-black uppercase tracking-wider text-[#FF5E1A]">
                        {dish.tag}
                      </div>
                      <div className="text-xs font-extrabold text-[#FFF7E6] leading-tight">
                        {dish.title}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {suggestions && suggestions.usuals.usuals.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-[#191E19] border-2 border-[#2A312A]">
                <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#FFC900] mb-2">
                  <History className="w-3.5 h-3.5 text-[#00C853]" /> Your usuals
                </div>
                <div className="flex flex-wrap gap-2">
                  {suggestions.usuals.usuals.slice(0, 3).map((u) => (
                    <button
                      key={u.dish_id}
                      type="button"
                      onClick={() =>
                        sendMessage(`Order my usual ${u.dish_name} from ${u.restaurant_name}`)
                      }
                      className="px-3.5 py-1.5 rounded-xl bg-[#0B0D0B] border-2 border-[#2A312A] hover:border-[#FFC900] text-xs font-bold text-[#FFF7E6] transition cursor-pointer"
                    >
                      {u.dish_name} · ₹{u.price}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quick mood / Hinglish chips */}
            <div className="flex flex-wrap gap-2">
              {(suggestions?.quick_prompts ?? []).map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => sendMessage(chip.prompt)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-black border-2 transition cursor-pointer ${
                    chip.hinglish
                      ? "bg-[#FFC900] border-[#0B0D0B] text-[#0B0D0B] hover:bg-[#FFD93B]"
                      : "bg-[#1A1F1A] border-[#2C352C] text-[#E6ECE7] hover:border-[#FFC900] hover:text-[#FFC900]"
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"} gap-1.5`}
            >
              {m.traces && m.traces.length > 0 && <ActivityRow traces={m.traces} />}

              {(m.content || (streaming && m.role === "assistant")) && (
                <div
                  className={`max-w-[88%] rounded-[22px] px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap border-2 ${
                    m.role === "user"
                      ? "bg-[#FFC900] text-[#0B0D0B] border-[#0B0D0B] font-semibold rounded-br-sm"
                      : m.error
                      ? "bg-[#2A1D12] text-[#FFD9B3] border-[#FF5E1A]/60 rounded-bl-sm text-xs"
                      : "bg-[#1D221D] text-[#FFF7E6] border-[#2D362D] rounded-bl-sm"
                  }`}
                >
                  {m.content || (
                    <span className="inline-flex items-center gap-2 text-xs text-[#FFC900] font-bold">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Cooking up tasty picks...
                    </span>
                  )}
                </div>
              )}

              {m.order && (
                <div className="w-full max-w-md mt-2">
                  <OrderTrackerCard initialOrder={m.order} compact />
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Chunky Dark Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage();
        }}
        className="p-3.5 border-t-2 border-[#222822] bg-[#101310] shrink-0"
      >
        <div className="flex items-center gap-2 bg-[#1A1F1A] border-2 border-[#2E372E] rounded-2xl px-2.5 py-2 focus-within:border-[#FFC900]">
          <button
            type="button"
            onClick={toggleVoiceInput}
            title="Speak your order"
            className={`p-2 rounded-xl transition cursor-pointer shrink-0 ${
              listening
                ? "bg-[#FFC900] text-[#0B0D0B] mic-active"
                : "text-[#9AA89D] hover:bg-[#262E26] hover:text-[#FFC900]"
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              listening
                ? "Listening... say what you're craving!"
                : 'Try: "spicy veg under ₹300", "make it two", "kuch tasty dikhao"...'
            }
            className="flex-1 bg-transparent text-sm text-[#FFF7E6] focus:outline-none placeholder:text-[#6B786D]"
          />

          <button
            type="submit"
            disabled={!input.trim() || streaming}
            className="px-3.5 py-2.5 rounded-xl bg-[#FFC900] hover:bg-[#FFD83B] text-[#0B0D0B] font-black transition cursor-pointer disabled:opacity-40 shrink-0 border border-[#0B0D0B]"
          >
            {streaming ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
