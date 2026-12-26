"use client";

import { Check, ShoppingBag, X } from "lucide-react";
import { getDishImage } from "@/lib/food-images";
import { formatINR } from "@/lib/utils";

export interface CartToastData {
  id: number;
  dishName: string;
  price?: number;
  itemCount: number;
  total: number;
  restaurantName?: string;
  kind?: "added" | "removed" | "blocked";
  message?: string;
}

interface CartToastProps {
  toast: CartToastData | null;
  onDismiss: () => void;
  onViewCart: () => void;
}

export default function CartToast({ toast, onDismiss, onViewCart }: CartToastProps) {
  if (!toast) return null;

  const isBlocked = toast.kind === "blocked";
  const isRemoved = toast.kind === "removed";

  return (
    <div
      key={toast.id}
      className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,440px)] animate-toast-pop pointer-events-auto"
    >
      <div
        className={`relative overflow-hidden rounded-[22px] border-2 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)] backdrop-blur-xl ${
          isBlocked
            ? "bg-[#2A1111]/95 border-red-500 text-[#FFE2E2]"
            : "bg-[#141A15]/95 border-[#FFC900] text-[#FFF7E6]"
        }`}
      >
        <div className="p-3.5 flex items-center gap-3">
          {/* Dish photo with bouncing check badge */}
          <div className="relative shrink-0">
            <img
              src={getDishImage(toast.dishName)}
              alt={toast.dishName}
              className="w-14 h-14 rounded-2xl object-cover ring-2 ring-[#FFC900]"
            />
            <span
              className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full border-2 border-[#0B0D0B] flex items-center justify-center shadow ${
                isBlocked
                  ? "bg-red-500 text-white"
                  : isRemoved
                  ? "bg-[#FF5E1A] text-[#0B0D0B]"
                  : "bg-[#00C853] text-[#0B0D0B]"
              }`}
            >
              {isBlocked ? <X className="w-3.5 h-3.5 stroke-[3]" /> : <Check className="w-3.5 h-3.5 stroke-[3]" />}
            </span>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  isBlocked
                    ? "bg-red-500/25 text-red-300"
                    : isRemoved
                    ? "bg-[#FF5E1A]/25 text-[#FFB394]"
                    : "bg-[#00C853]/20 text-[#5BFF9E]"
                }`}
              >
                {isBlocked ? "Safety Blocked" : isRemoved ? "Removed" : "Added to Bag!"}
              </span>
            </div>
            <div className="font-display text-sm font-extrabold leading-snug line-clamp-1 mt-0.5">
              {toast.dishName}
            </div>
            <div className="text-[11px] font-semibold text-[#B4C2B7] mt-0.5">
              {toast.message
                ? toast.message
                : `${toast.itemCount} item${toast.itemCount === 1 ? "" : "s"} · Total ${formatINR(toast.total)}`}
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="p-1 rounded-full text-[#8E9B91] hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            {!isBlocked && (
              <button
                type="button"
                onClick={() => {
                  onViewCart();
                  onDismiss();
                }}
                className="px-3 py-1 rounded-xl bg-[#FFC900] hover:bg-[#FFD83B] text-[#0B0D0B] text-[11px] font-black inline-flex items-center gap-1 cursor-pointer border border-[#0B0D0B]"
              >
                <ShoppingBag className="w-3 h-3" /> View
              </button>
            )}
          </div>
        </div>

        {/* Auto-dismiss shrinking timer bar */}
        <div className="h-1 w-full bg-white/10">
          <div
            className={`h-full animate-progress-shrink ${
              isBlocked ? "bg-red-500" : "bg-[#FFC900]"
            }`}
          />
        </div>
      </div>
    </div>
  );
}
