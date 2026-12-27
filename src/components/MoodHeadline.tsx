"use client";

interface MoodHeadlineProps {
  onPickPlate?: (prompt: string) => void;
  leftImage?: string;
  rightImage?: string;
  leftAlt?: string;
  rightAlt?: string;
  leftPrompt?: string;
  rightPrompt?: string;
}

/**
 * Editorial "What's Your M [plate] [plate] D Today?" headline
 * with two distinct glowing circular food plates rotating smoothly!
 */
export default function MoodHeadline({
  onPickPlate,
  leftImage = "/images/north-indian.jpg",
  rightImage = "/images/south-indian.jpg",
  leftAlt = "Signature curry dish",
  rightAlt = "Crispy dosa plate",
  leftPrompt = "Suggest a dish that fits my diet, allergens, and budget",
  rightPrompt = "Show a fast-arriving safe meal under my budget",
}: MoodHeadlineProps) {
  // Always ensure the two plates look visually distinct
  const resolvedRight =
    rightImage === leftImage
      ? leftImage === "/images/desserts.jpg"
        ? "/images/south-indian.jpg"
        : "/images/desserts.jpg"
      : rightImage;

  return (
    <div className="flex flex-col items-start select-none">
      <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#FFD13B]/90 mb-1.5">
        What&apos;s your
      </span>

      <div className="flex items-center gap-1.5 sm:gap-2.5 font-display text-[#FFF7EA] text-5xl sm:text-6xl leading-none tracking-tight">
        <span>M</span>

        <button
          type="button"
          onClick={() => onPickPlate?.(leftPrompt)}
          aria-label={`Order ${leftAlt}`}
          className="relative w-12 h-12 sm:w-16 sm:h-16 rounded-full overflow-hidden ring-3 ring-[#FFD13B] shadow-[0_0_26px_rgba(255,209,59,0.4)] hover:scale-110 transition-transform duration-300 cursor-pointer shrink-0 bg-[#171513]"
        >
          <img
            src={leftImage}
            alt={leftAlt}
            className="w-full h-full object-cover animate-[spin_28s_linear_infinite]"
          />
        </button>

        <button
          type="button"
          onClick={() => onPickPlate?.(rightPrompt)}
          aria-label={`Order ${rightAlt}`}
          className="relative w-12 h-12 sm:w-16 sm:h-16 rounded-full overflow-hidden ring-3 ring-[#FF5722] shadow-[0_0_26px_rgba(255,87,34,0.4)] hover:scale-110 transition-transform duration-300 cursor-pointer shrink-0 bg-[#171513]"
        >
          <img
            src={resolvedRight}
            alt={rightAlt}
            className="w-full h-full object-cover animate-[spin_32s_linear_infinite_reverse]"
          />
        </button>

        <span>D</span>
      </div>

      <span className="font-display text-2xl sm:text-3xl text-[#22D36B] leading-none mt-1">
        today?
      </span>
    </div>
  );
}
