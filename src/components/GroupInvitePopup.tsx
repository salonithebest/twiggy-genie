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
      className="fixed inset-0 z-50 flex items-start justify-center pt-10 sm:pt-16 px-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Watch party invite"
        className="relative w-full max-w-md rounded-3xl border border-[#FFD13B]/40 bg-gradient-to-b from-[#6B0A1A] via-[#4A0712] to-[#23040A] text-[#FFF7EA] shadow-2xl p-6 text-center"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close invite"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/40 hover:bg-[#FFD13B] text-[#FFF7EA] hover:text-[#0D0C0B] border border-white/20 flex items-center justify-center cursor-pointer transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFD13B] text-[#0D0C0B] text-[11px] font-bold mb-3">
          <Users className="w-3.5 h-3.5" /> Watch party · {groupCode}
        </div>

        <h2 className="font-display text-3xl leading-tight">Will you...</h2>

        <div className="relative mx-auto my-5 w-44 h-40 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-[#FFD13B]/25 blur-2xl animate-pulse" />
          <div className="absolute top-0 w-32 h-14 rounded-t-3xl bg-gradient-to-b from-[#A3142C] to-[#5E0A18] border border-white/20 -rotate-3" />
          <div className="absolute bottom-2 w-36 h-22 rounded-3xl bg-gradient-to-b from-[#8A1025] to-[#3B050E] border border-[#FFD13B]/40 shadow-2xl" />
          <div className="relative z-10 w-28 h-28 rounded-full overflow-hidden ring-4 ring-[#FFD13B] shadow-xl animate-float-gentle">
            <img src="/images/north-indian.jpg" alt="Group feast" className="w-full h-full object-cover" />
          </div>
          <Sparkles className="absolute top-2 left-2 w-5 h-5 text-[#FFD13B]" />
        </div>

        <p className="font-display text-2xl text-[#FFD13B]">feast with us?</p>
        <p className="text-xs text-[#F5D6DC] mt-1.5">
          Director: <span className="font-bold text-white">{hostName}</span> · Share link so friends can add dishes with zero login.
        </p>

        <div className="mt-4 flex items-center gap-2 rounded-2xl bg-black/45 border border-white/20 p-1.5">
          <input
            readOnly
            value={groupLink}
            aria-label="Shareable watch party link"
            className="flex-1 bg-transparent font-mono-num text-xs text-[#FFF7EA] px-2 focus:outline-none truncate"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="px-3.5 py-1.5 rounded-xl bg-[#FFD13B] text-[#0D0C0B] text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 mt-4">
          <a
            href={groupLink}
            target="_blank"
            rel="noreferrer"
            className="py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold text-[#FFF7EA] inline-flex items-center justify-center gap-1.5 transition"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Open page
          </a>
          <button
            type="button"
            disabled={pulling}
            onClick={handlePull}
            className="py-2.5 rounded-xl bg-[#22D36B] hover:bg-[#3CE080] text-[#0D0C0B] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {pulling && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Pull items
          </button>
        </div>
      </div>
    </div>
  );
}
