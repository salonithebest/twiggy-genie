"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Loader2, Users, X } from "lucide-react";

interface GroupInvitePopupProps {
  groupCode: string;
  groupLink: string;
  hostName: string;
  onClose: () => void;
  onPullItems: () => Promise<void>;
}

/**
 * Sharp top-center Watch Party modal (zero circles, zero ovals).
 * Host is labeled "Director." with a crisp X close button at the top-right corner.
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
      className="fixed inset-0 z-50 flex items-start justify-center pt-10 sm:pt-16 px-4 bg-black/80"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Watch party invite"
        className="relative w-full max-w-md border-2 border-[#FFD60A] bg-[#072128] text-[#FFF4E0] shadow-hard-orange p-6"
      >
        {/* Top-right X button (sharp square) */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close watch party invite"
          className="absolute top-3 right-3 w-8 h-8 bg-[#0A0A0A] hover:bg-[#FFD60A] text-[#FFF4E0] hover:text-[#0A0A0A] border-2 border-[#FFF4E0] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-[#FFD60A] text-[#0A0A0A] font-mono-num text-[10px] font-bold uppercase mb-3">
          <Users className="w-3 h-3" /> Watch party · {groupCode}
        </div>

        <h2 className="font-display text-4xl leading-none">WILL YOU...</h2>

        {/* Sharp square framed dish reveal */}
        <div className="relative mx-auto my-5 w-40 h-40 border-4 border-[#FFD60A] bg-[#0A0A0A] shadow-hard-orange overflow-hidden">
          <img
            src="/images/north-indian.jpg"
            alt="Group feast preview"
            className="w-full h-full object-cover animate-push-in"
          />
          <span className="absolute bottom-0 inset-x-0 bg-[#0A0A0A] text-[#C8FF00] font-mono-num text-[10px] font-bold uppercase text-center py-0.5 border-t border-[#FFD60A]">
            Director: {hostName}
          </span>
        </div>

        <p className="font-display text-3xl text-[#FFD60A] leading-none">
          FEAST WITH US?
        </p>
        <p className="text-xs text-[#D1C4AC] mt-2">
          Share this ticket. Friends pick dishes with zero login required.
        </p>

        <div className="mt-4 flex items-center gap-2 bg-[#0A0A0A] border-2 border-[#2A3136] p-1.5">
          <input
            readOnly
            value={groupLink}
            aria-label="Shareable watch party link"
            className="flex-1 bg-transparent font-mono-num text-xs text-[#FFF4E0] px-2 focus:outline-none truncate"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="px-3 py-1.5 bg-[#FFD60A] text-[#0A0A0A] font-mono-num text-xs font-bold uppercase inline-flex items-center gap-1 shrink-0 cursor-pointer"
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
            className="py-2.5 bg-[#0A0A0A] hover:bg-[#1C2328] border-2 border-[#FFF4E0] text-xs font-bold text-[#FFF4E0] inline-flex items-center justify-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Open page
          </a>
          <button
            type="button"
            disabled={pulling}
            onClick={handlePull}
            className="py-2.5 bg-[#C8FF00] hover:bg-[#FFD60A] text-[#0A0A0A] btn-hard text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {pulling && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Pull items
          </button>
        </div>
      </div>
    </div>
  );
}
