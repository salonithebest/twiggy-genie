"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Loader2, Sparkles, Users, X } from "lucide-react";

interface GroupInvitePopupProps {
  groupCode: string;
  groupLink: string;
  hostName: string;
  onClose: () => void;
  onPullItems: () => Promise<void>;
}

/**
 * Show-stopping top-center modal inspired by "Will you... get biryani with me?"
 * Deep velvet crimson ring-box poster revealing a glowing circular food plate,
 * crisp copyable invite link, and a clear X close button at the top-right corner.
 */
export default function GroupInvitePopup({
  groupCode,
  groupLink,
  hostName,
  onClose,
  onPullItems,
}: GroupInvitePopupProps) {
  const [copied, setCopied] = useState(false);
  const [pulling, setPulling] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(groupLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePull = async () => {
    setPulling(true);
    try {
      await onPullItems();
    } finally {
      setPulling(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-10 sm:pt-14 px-4 bg-black/75 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-[32px] overflow-hidden border-2 border-[#FFC900] bg-gradient-to-b from-[#6B0A1A] via-[#4D0713] to-[#26040A] text-[#FFF7E6] shadow-[0_30px_90px_-15px_rgba(255,94,26,0.45)] p-6 text-center"
      >
        {/* Top-right Close (X) Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close group order invite"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/40 hover:bg-[#FFC900] text-[#FFF7E6] hover:text-[#0B0D0B] border-2 border-white/25 hover:border-[#0B0D0B] flex items-center justify-center transition cursor-pointer"
        >
          <X className="w-4 h-4 stroke-[3]" />
        </button>

        {/* Pill badge */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFC900] text-[#0B0D0B] text-[10px] font-black uppercase tracking-wider border border-[#0B0D0B] mb-3">
          <Users className="w-3 h-3" /> Group Order · {groupCode}
        </div>

        {/* Poster Headline */}
        <h2 className="font-display text-3xl sm:text-4xl font-extrabold leading-[1.02] tracking-tight">
          Will you...
        </h2>

        {/* Velvet Ring-Box Reveal with glowing food plate! */}
        <div className="relative mx-auto my-5 w-48 h-44 flex items-center justify-center">
          {/* Ambient golden ring glow */}
          <div className="absolute inset-0 rounded-full bg-[#FFC900]/25 blur-2xl animate-pulse" />

          {/* Open velvet box top lid */}
          <div className="absolute top-0 w-36 h-16 rounded-t-[26px] bg-gradient-to-b from-[#A3142C] to-[#5E0A18] border-2 border-[#FF8FA3]/40 shadow-inner -rotate-3" />

          {/* Box base */}
          <div className="absolute bottom-2 w-40 h-24 rounded-[26px] bg-gradient-to-b from-[#8A1025] to-[#3B050E] border-2 border-[#FFC900]/50 shadow-[0_20px_35px_rgba(0,0,0,0.6)] flex items-center justify-center">
            {/* Velvet cushion slit */}
            <div className="w-28 h-12 rounded-2xl bg-[#240308] border border-white/10" />
          </div>

          {/* Glowing sizzling circular dish rising from the ring box! */}
          <div className="relative z-10 w-28 h-28 rounded-full overflow-hidden ring-4 ring-[#FFC900] shadow-[0_0_32px_rgba(255,201,0,0.65)] animate-burger-bounce">
            <img
              src="/images/north-indian.jpg"
              alt="Delicious feast"
              className="w-full h-full object-cover"
            />
          </div>

          {/* Sparkles */}
          <Sparkles className="absolute top-3 left-3 w-5 h-5 text-[#FFC900] animate-pulse" />
          <Sparkles className="absolute bottom-6 right-2 w-4 h-4 text-[#FFE066] animate-pulse" />
        </div>

        <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#FFC900] leading-tight">
          feast with me?
        </p>
        <p className="text-xs text-[#F5D6DC] mt-1.5 font-medium">
          Share this link from <span className="font-bold text-white">{hostName}</span> — friends pick dishes with zero login required!
        </p>

        {/* Shareable link box */}
        <div className="mt-4 flex items-center gap-2 bg-black/45 border-2 border-white/20 rounded-2xl p-2">
          <input
            readOnly
            value={groupLink}
            className="flex-1 bg-transparent text-xs font-mono text-[#FFF7E6] px-2 focus:outline-none truncate"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="px-3 py-1.5 rounded-xl bg-[#FFC900] hover:bg-[#FFD83B] text-[#0B0D0B] text-xs font-black inline-flex items-center gap-1 shrink-0 cursor-pointer transition"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2.5 mt-4">
          <a
            href={groupLink}
            target="_blank"
            rel="noreferrer"
            className="py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-extrabold text-[#FFF7E6] inline-flex items-center justify-center gap-1.5 transition"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Open Page
          </a>
          <button
            type="button"
            disabled={pulling}
            onClick={handlePull}
            className="py-2.5 rounded-xl bg-[#00C853] hover:bg-[#00DF5E] text-[#0B0D0B] border-2 border-[#0B0D0B] text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition disabled:opacity-50"
          >
            {pulling && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Pull Friends&apos; Items
          </button>
        </div>
      </div>
    </div>
  );
}
