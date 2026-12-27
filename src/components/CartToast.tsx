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
      className="fixed top-20 left-1/2 z-50 w-[min(92vw,440px)] animate-toast-bounce"
    >
      <div
        className={`rounded-2xl overflow-hidden comic-heavy comic-shadow ${
          isBlocked
            ? "bg-[#FFF0EE] text-[#11110F]"
            : isRemoved
            ? "bg-[#FFFAF0] text-[#11110F]"
            : "bg-[#FFFAF0] text-[#11110F]"
        }`}
      >
        <div
          className={`h-1.5 w-full ${
            isBlocked ? "bg-[#FE1701]" : isRemoved ? "bg-[#FF6500]" : "bg-[#5AC52F]"
          }`}
        />
        <div className="p-3.5 flex items-center gap-3">
          <div className="relative shrink-0">
            <img
              src={getDishImage(toast.dishName)}
              alt={toast.dishName}
              className="w-12 h-12 rounded-xl object-cover comic-border"
            />
            <span
              className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center border-2 border-[#11110F] ${
                isBlocked
                  ? "bg-[#FE1701] text-[#FFFAF0]"
                  : isRemoved
                  ? "bg-[#FF6500] text-[#FFFAF0]"
                  : "bg-[#5AC52F] text-[#11110F]"
              }`}
            >
              {isBlocked ? <X className="w-3 h-3 stroke-[3]" /> : <Check className="w-3 h-3 stroke-[3]" />}
            </span>
          </div>

          <div className="flex-1 min-w-0">
            <div
              className={`text-[10px] font-extrabold uppercase tracking-wider ${
                isBlocked ? "text-[#FE1701]" : isRemoved ? "text-[#FF6500]" : "text-[#0F8A3B]"
              }`}
            >
              {isBlocked ? "Safety blocked" : isRemoved ? "Removed from bag" : "Added to bag!"}
            </div>
            <div className="text-sm font-extrabold leading-snug line-clamp-2 text-[#11110F] mt-0.5">
              {toast.dishName}
            </div>
            <div className="font-mono-num text-[11px] font-bold text-[#5A5344]">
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
              className="p-1 rounded-full text-[#5A5344] hover:text-[#11110F] hover:bg-[#F3EAD6] cursor-pointer"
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
                className="pal-btn px-3 py-1 rounded-full bg-[#FFC521] text-[#11110F] text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <ShoppingBag className="w-3 h-3" /> View bag
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
