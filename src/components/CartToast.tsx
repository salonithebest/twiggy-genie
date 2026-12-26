"use client";

import { CheckSquare, ShoppingBag, X } from "lucide-react";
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

/**
 * Sharp rectangular "snapped into bag" toast (zero circles, zero ovals, hard offset shadow).
 */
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
        className={`overflow-hidden border-2 shadow-hard ${
          isBlocked
            ? "bg-[#2B0C0C] border-[#FF2D2D] text-[#FFF4E0]"
            : "bg-[#0A0A0A] border-[#FFD60A] text-[#FFF4E0]"
        }`}
      >
        <div className="p-3 flex items-center gap-3">
          <img
            src={getDishImage(toast.dishName)}
            alt={toast.dishName}
            className="w-12 h-12 object-cover shrink-0 border-2 border-[#FFD60A]"
          />

          <div className="flex-1 min-w-0">
            <span
              className={`inline-flex items-center gap-1 font-mono-num text-[10px] font-bold uppercase px-1.5 py-0.5 ${
                isBlocked
                  ? "bg-[#FF2D2D] text-[#0A0A0A]"
                  : isRemoved
                  ? "bg-[#FF4D12] text-[#0A0A0A]"
                  : "bg-[#C8FF00] text-[#0A0A0A]"
              }`}
            >
              {isBlocked ? <X className="w-3 h-3" /> : <CheckSquare className="w-3 h-3" />}
              {isBlocked ? "blocked" : isRemoved ? "removed" : "in the bag"}
            </span>
            <div className="font-display text-base leading-tight line-clamp-2 mt-1">
              {toast.dishName}
            </div>
            <div className="font-mono-num text-[11px] text-[#D1C4AC]">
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
              className="p-1 bg-[#12171A] border border-[#2A3136] text-[#FFF4E0] hover:bg-[#FFD60A] hover:text-[#0A0A0A] cursor-pointer"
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
                className="px-2.5 py-1 bg-[#FFD60A] text-[#0A0A0A] font-mono-num text-[10px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer border border-[#0A0A0A]"
              >
                <ShoppingBag className="w-3 h-3" /> Open
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
