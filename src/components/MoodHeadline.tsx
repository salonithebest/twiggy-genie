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
 * Sharp rectangular poster headline inspired by "What's Your MOOD Today?"
 * Zero circles/ovals: uses crisp square food frames with hard offset shadows.
 */
export default function MoodHeadline({
  onPickPlate,
  leftImage = "/images/north-indian.jpg",
  rightImage = "/images/south-indian.jpg",
  leftAlt = "Hot North Indian curry",
  rightAlt = "Crispy South Indian dosa",
  leftPrompt = "Suggest a dish that fits my diet, allergens, and budget",
  rightPrompt = "Show a fast-arriving safe meal under my budget",
}: MoodHeadlineProps) {
  return (
    <div className="flex flex-col items-start select-none">
      <span className="font-mono-num text-[11px] font-bold uppercase tracking-[0.25em] text-[#FF4D12] bg-[#0A0A0A] px-2 py-0.5 border border-[#FF4D12] mb-2">
        what&apos;s your
      </span>

      <div className="flex items-center gap-1.5 sm:gap-2 font-display text-[#FFF4E0] text-5xl sm:text-6xl leading-none">
        <span>M</span>

        <button
          type="button"
          onClick={() => onPickPlate?.(leftPrompt)}
          aria-label={`Order ${leftAlt}`}
          className="w-11 h-11 sm:w-14 sm:h-14 overflow-hidden border-2 border-[#FFD60A] shadow-hard hover:-translate-y-1 transition cursor-pointer shrink-0 bg-[#0A0A0A]"
        >
          <img src={leftImage} alt={leftAlt} className="w-full h-full object-cover" />
        </button>

        <button
          type="button"
          onClick={() => onPickPlate?.(rightPrompt)}
          aria-label={`Order ${rightAlt}`}
          className="w-11 h-11 sm:w-14 sm:h-14 overflow-hidden border-2 border-[#FF4D12] shadow-hard hover:-translate-y-1 transition cursor-pointer shrink-0 bg-[#0A0A0A]"
        >
          <img src={rightImage} alt={rightAlt} className="w-full h-full object-cover" />
        </button>

        <span>D</span>
      </div>

      <span className="font-display text-2xl sm:text-3xl text-[#FFD60A] leading-none mt-1">
        TODAY?
      </span>
    </div>
  );
}
