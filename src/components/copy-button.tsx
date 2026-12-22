"use client";

import { useState } from "react";

export function CopyButton({
  value,
  iconOnly = false,
  label,
}: {
  value: string;
  iconOnly?: boolean;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      className={label ? "inline-flex h-8 items-center rounded-[4px] bg-[#0f6cbd] px-3 text-white hover:bg-[#115ea3]" : "inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[#0f6cbd] hover:bg-[#f0f6fc]"}
      aria-label={copied ? "Copied" : `Copy ${value}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        } catch {
          setCopied(false);
        }
      }}
    >
      {label ? null : (
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
          <rect x="5" y="5" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <path d="M4 11H3.5A1.5 1.5 0 0 1 2 9.5v-6A1.5 1.5 0 0 1 3.5 2h6A1.5 1.5 0 0 1 11 3.5V4" fill="none" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      )}
      {iconOnly ? null : <span className={label ? "text-sm font-semibold" : "text-xs font-medium"}>{copied ? "Copied" : label ?? "Copy"}</span>}
    </button>
  );
}
