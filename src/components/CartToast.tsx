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
      role="status"
      aria-live="polite"
      className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,440px)] animate-camera-shake"
    >
      <div
        className={`rounded-2xl overflow-hidden border backdrop-blur-xl shadow-2xl ${
          isBlocked
            ? "bg-[#2C1412]/95 border-[#FF5722]/60 text-[#FFF7EA]"
            : "bg-[#1A1714]/95 border-[#FFD13B]/50 text-[#FFF7EA]"
        }`}
      >
        <div className="p-3.5 flex items-center gap-3">
          <div className="relative shrink-0">
            <img
              src={getDishImage(toast.dishName)}
              alt={toast.dishName}
              className="w-12 h-12 rounded-xl object-cover ring-2 ring-[#FFD13B]/60"
            />
            <span
              className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center border-2 border-[#1A1714] ${
                isBlocked
                  ? "bg-red-500 text-white"
                  : isRemoved
                  ? "bg-[#FF5722] text-white"
                  : "bg-[#22D36B] text-[#0D0C0B]"
              }`}
            >
              {isBlocked ? <X className="w-3 h-3" /> : <Check className="w-3 h-3 stroke-[3]" />}
            </span>
          </div>

          <div className="flex-1 min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#FFD13B]">
              {isBlocked ? "Safety blocked" : isRemoved ? "Removed" : "Added to bag"}
            </div>
            <div className="text-sm font-bold leading-snug line-clamp-2 mt-0.5">
              {toast.dishName}
            </div>
            <div className="font-mono-num text-[11px] text-[#C9BFA9]">
              {toast.message
                ? toast.message
                : `${toast.itemCount} item${toast.itemCount === 1 ? "" : "s"} · ${formatINR(toast.total)}`}
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Close notification"
              className="p-1 rounded-full text-[#9D9380] hover:text-white hover:bg-white/10 cursor-pointer"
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
                className="px-3 py-1 rounded-full bg-[#FFD13B] text-[#0D0C0B] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <ShoppingBag className="w-3 h-3" /> View
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
