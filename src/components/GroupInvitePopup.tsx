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
      className="fixed inset-0 z-50 flex items-start justify-center pt-10 sm:pt-16 px-4 bg-[#11110F]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Watch party invite"
        className="relative w-full max-w-md rounded-3xl comic-heavy comic-shadow-lg bg-[#FE1701] text-[#FFFAF0] p-6 text-center"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close invite"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#FFFAF0] hover:bg-[#FFC521] text-[#11110F] border-2 border-[#11110F] flex items-center justify-center cursor-pointer transition"
        >
          <X className="w-4 h-4 stroke-[2.5]" />
        </button>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFC521] border-2 border-[#11110F] text-[#11110F] text-[11px] font-extrabold mb-3 shadow-[2px_2px_0_#11110F]">
          <Users className="w-3.5 h-3.5" /> Watch party · {groupCode}
        </div>

        <h2 className="font-display text-3xl leading-tight">Will you...</h2>

        <div className="relative mx-auto my-5 w-44 h-40 flex items-center justify-center">
          <div className="absolute top-0 w-32 h-14 rounded-t-3xl bg-[#8F0A00] comic-border -rotate-3" />
          <div className="absolute bottom-2 w-36 h-22 rounded-3xl bg-[#B30F00] comic-heavy shadow-[4px_4px_0_#11110F]" />
          <div className="relative z-10 w-28 h-28 rounded-full overflow-hidden border-[4px] border-[#FFC521] shadow-[0_6px_0_#11110F] animate-float-gentle">
            <img src="/images/north-indian.jpg" alt="Group feast" className="w-full h-full object-cover" />
          </div>
          <Sparkles className="absolute top-2 left-2 w-6 h-6 text-[#FFC521]" />
        </div>

        <p className="font-display text-2xl text-[#FFC521]">feast with us?</p>
        <p className="text-xs font-bold text-[#FFFAF0]/90 mt-1.5">
          Director: <span className="underline">{hostName}</span> · Share link so friends add dishes with zero login.
        </p>

        <div className="mt-4 flex items-center gap-2 rounded-full bg-[#FFFAF0] comic-border p-1.5">
          <input
            readOnly
            value={groupLink}
            aria-label="Shareable watch party link"
            className="flex-1 bg-transparent font-mono-num text-xs font-bold text-[#11110F] px-2 focus:outline-none truncate"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="pal-btn px-3.5 py-1.5 rounded-full bg-[#FFC521] text-[#11110F] text-xs font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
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
            className="pal-btn py-2.5 rounded-full bg-[#FFFAF0] text-[#11110F] text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Open page
          </a>
          <button
            type="button"
            disabled={pulling}
            onClick={handlePull}
            className="pal-btn py-2.5 rounded-full bg-[#5AC52F] text-[#11110F] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {pulling && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Pull items
          </button>
        </div>
      </div>
    </div>
  );
}
