"use client";

interface WaveDividerProps {
  topColor: string;
  bottomColor: string;
  flip?: boolean;
}

/**
 * Organic dripping wave divider inspired by peppals.site band transitions.
 */
export default function WaveDivider({ topColor, bottomColor, flip = false }: WaveDividerProps) {
  return (
    <div
      className="w-full overflow-hidden leading-none -my-px select-none"
      style={{ backgroundColor: bottomColor }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 90"
        preserveAspectRatio="none"
        className={`w-full h-10 sm:h-14 block ${flip ? "scale-x-[-1]" : ""}`}
      >
        <path
          d="M0,0 L1440,0 L1440,28 C1340,68 1245,10 1130,44 C1015,78 925,18 820,48 C715,78 605,6 490,46 C375,86 270,12 165,42 C85,64 35,38 0,52 Z"
          fill={topColor}
        />
      </svg>
    </div>
  );
}
