"use client";

interface MoodHeadlineProps {
  onPickPlate?: (prompt: string) => void;
}

/**
 * Viral editorial poster headline inspired by "What's Your M [plate] [plate] D Today?"
 * Uses two real studio circular food plates as the O's — click either to crave!
 */
export default function MoodHeadline({ onPickPlate }: MoodHeadlineProps) {
  return (
    <div className="flex flex-col items-center text-center select-none py-1">
      <span className="text-xs sm:text-sm font-extrabold uppercase tracking-[0.22em] text-[#FFC900] mb-1">
        What&apos;s Your
      </span>

      <div className="flex items-center justify-center gap-1 sm:gap-2 font-display font-black tracking-tighter text-[#FFF7E6] text-5xl sm:text-7xl leading-none">
        <span>M</span>

        <button
          type="button"
          onClick={() => onPickPlate?.("Find creamy veg North Indian paneer under ₹350")}
          title="Crave creamy Butter Paneer"
          className="group relative w-12 h-12 sm:w-16 sm:h-16 rounded-full overflow-hidden ring-4 ring-[#FFC900] shadow-[0_0_24px_rgba(255,201,0,0.45)] transition-transform duration-300 hover:scale-115 hover:rotate-12 cursor-pointer shrink-0"
        >
          <img
            src="/images/north-indian.jpg"
            alt="Butter Paneer"
            className="w-full h-full object-cover animate-[spin_28s_linear_infinite]"
          />
        </button>

        <button
          type="button"
          onClick={() => onPickPlate?.("Order spicy Chinese noodles that fits my diet and allergies")}
          title="Crave sizzling Hakka Noodles"
          className="group relative w-12 h-12 sm:w-16 sm:h-16 rounded-full overflow-hidden ring-4 ring-[#FF5E1A] shadow-[0_0_24px_rgba(255,94,26,0.45)] transition-transform duration-300 hover:scale-115 hover:-rotate-12 cursor-pointer shrink-0"
        >
          <img
            src="/images/chinese.jpg"
            alt="Hakka Noodles"
            className="w-full h-full object-cover animate-[spin_32s_linear_infinite_reverse]"
          />
        </button>

        <span>D</span>
      </div>

      <span className="font-display text-xl sm:text-2xl font-extrabold text-[#00C853] tracking-tight mt-0.5">
        Today?
      </span>
    </div>
  );
}
