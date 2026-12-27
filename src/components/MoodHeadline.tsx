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
 * Playful Pep Pals cream-and-ink "What's Your MOOD Today?" poster
 * with two distinct circular dish stickers.
 */
export default function MoodHeadline({
  onPickPlate,
  leftImage = "/images/north-indian.jpg",
  rightImage = "/images/south-indian.jpg",
  leftAlt = "Signature curry",
  rightAlt = "Crispy dosa",
  leftPrompt = "Suggest a safe dish under my budget",
  rightPrompt = "Show a fast-arriving safe meal under my budget",
}: MoodHeadlineProps) {
  const resolvedRight =
    rightImage === leftImage
      ? leftImage === "/images/desserts.jpg"
        ? "/images/south-indian.jpg"
        : "/images/desserts.jpg"
      : rightImage;

  return (
    <div className="flex flex-col items-start select-none">
      <span className="font-hand text-2xl font-bold text-[#11110F] leading-none mb-1">
        What&apos;s your
      </span>

      <div className="flex items-center gap-1.5 sm:gap-2 font-display text-[#11110F] text-5xl sm:text-6xl leading-none uppercase">
        <span>M</span>
        <button
          type="button"
          onClick={() => onPickPlate?.(leftPrompt)}
          aria-label={`Order ${leftAlt}`}
          className="w-12 h-12 sm:w-16 sm:h-16 rounded-full overflow-hidden comic-heavy bg-white sticker cursor-pointer shrink-0"
        >
          <img src={leftImage} alt={leftAlt} className="w-full h-full object-cover" />
        </button>
        <button
          type="button"
          onClick={() => onPickPlate?.(rightPrompt)}
          aria-label={`Order ${rightAlt}`}
          className="w-12 h-12 sm:w-16 sm:h-16 rounded-full overflow-hidden comic-heavy bg-white sticker cursor-pointer shrink-0"
        >
          <img src={resolvedRight} alt={rightAlt} className="w-full h-full object-cover" />
        </button>
        <span>D</span>
      </div>

      <span className="font-display text-2xl sm:text-3xl text-[#FFFAF0] drop-shadow-[3px_3px_0_#11110F] leading-none mt-1 uppercase">
        TODAY?
      </span>
    </div>
  );
}
