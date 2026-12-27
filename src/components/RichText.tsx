"use client";

import React from "react";

interface RichTextProps {
  text: string;
  className?: string;
}

/**
 * Safe React Markdown renderer for Genie chat replies.
 * Renders **bold**, *italic*, `code`, bullet lists, and headings
 * WITHOUT dangerouslySetInnerHTML or raw ** / * markers.
 * Tuned for high contrast on Pep Pals cream/white bubbles.
 */
function renderInline(line: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let partIdx = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      nodes.push(line.slice(lastIdx, match.index));
    }
    const raw = match[0];
    if (raw.startsWith("**") && raw.endsWith("**")) {
      nodes.push(
        <strong key={`${keyPrefix}-b-${partIdx++}`} className="font-extrabold text-[#11110F]">
          {raw.slice(2, -2)}
        </strong>
      );
    } else if (raw.startsWith("*") && raw.endsWith("*")) {
      nodes.push(
        <em key={`${keyPrefix}-i-${partIdx++}`} className="italic text-[#5A5344]">
          {raw.slice(1, -1)}
        </em>
      );
    } else if (raw.startsWith("`") && raw.endsWith("`")) {
      nodes.push(
        <code
          key={`${keyPrefix}-c-${partIdx++}`}
          className="font-mono-num text-[0.88em] px-1.5 py-0.5 rounded-md bg-[#F3EAD6] text-[#11110F] border-2 border-[#11110F]/80 font-bold"
        >
          {raw.slice(1, -1)}
        </code>
      );
    }
    lastIdx = match.index + raw.length;
  }

  if (lastIdx < line.length) {
    nodes.push(line.slice(lastIdx));
  }
  return nodes.map((n, i) =>
    typeof n === "string" ? (
      <React.Fragment key={`${keyPrefix}-t-${i}`}>
        {n.replace(/\*\*/g, "")}
      </React.Fragment>
    ) : (
      n
    )
  );
}

export default function RichText({ text, className = "" }: RichTextProps) {
  const lines = text.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let listItems: React.ReactNode[] = [];

  const flushList = (idx: number) => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`ul-${idx}`} className="space-y-1 my-1.5 pl-4 border-l-[3px] border-[#FF6500]">
          {listItems}
        </ul>
      );
      listItems = [];
    }
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList(idx);
      return;
    }

    const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      listItems.push(
        <li key={`li-${idx}`} className="leading-relaxed">
          {renderInline(bulletMatch[1], `li-${idx}`)}
        </li>
      );
      return;
    }

    const numMatch = trimmed.match(/^\d+[.)]\s+(.+)$/);
    if (numMatch) {
      listItems.push(
        <li key={`num-${idx}`} className="leading-relaxed">
          {renderInline(numMatch[1], `num-${idx}`)}
        </li>
      );
      return;
    }

    flushList(idx);

    const headingMatch = trimmed.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      blocks.push(
        <div
          key={`h-${idx}`}
          className="font-display text-base tracking-tight text-[#FF6500] uppercase mt-1"
        >
          {headingMatch[1].replace(/\*\*/g, "")}
        </div>
      );
      return;
    }

    blocks.push(
      <p key={`p-${idx}`} className="leading-relaxed">
        {renderInline(trimmed, `p-${idx}`)}
      </p>
    );
  });

  flushList(lines.length);

  return <div className={`space-y-1.5 text-[#11110F] ${className}`}>{blocks}</div>;
}
