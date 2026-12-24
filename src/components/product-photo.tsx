"use client";

import { useEffect, useState } from "react";
import { categoryTone } from "@/lib/constants";

export function ProductVisual({
  title,
  brand,
  category,
  frame = 0,
  className = "",
}: {
  title: string;
  brand: string;
  category: string;
  frame?: number;
  className?: string;
}) {
  const tone = categoryTone(category);
  const shift = frame;
  const gradientId = `g-${brand}-${category}-${title}-${shift}`.replace(/[^a-z0-9]+/gi, "");
  return (
    <svg viewBox="0 0 320 220" className={className} role="img" aria-label={`${brand} ${title}`}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={tone.from} />
          <stop offset="1" stopColor={tone.to} />
        </linearGradient>
      </defs>
      <rect width="320" height="220" fill={`url(#${gradientId})`} />
      <g transform={`translate(${18 + shift * 10} ${28 - shift * 4})`}>
        <rect x="28" y="36" width="210" height="120" rx="14" fill="#fff" opacity="0.92" />
        <rect x="48" y="56" width="120" height="14" rx="4" fill={tone.ink} opacity="0.85" />
        <rect x="48" y="80" width="78" height="8" rx="3" fill={tone.ink} opacity="0.35" />
        <rect x="48" y="112" width="64" height="22" rx="4" fill={tone.to} />
        <circle cx="196" cy="96" r={22 - shift * 2} fill={tone.ink} opacity="0.12" />
        <path d="M186 96h20M196 86v20" stroke={tone.ink} strokeWidth="2" opacity="0.45" />
      </g>
      <text x="20" y="204" fill={tone.ink} fontSize="12" fontFamily="Segoe UI, sans-serif" opacity="0.8">
        {brand}
      </text>
    </svg>
  );
}

export function ProductPhoto({
  src,
  title,
  brand,
  category,
  frame = 0,
  className = "",
}: {
  src?: string;
  title: string;
  brand: string;
  category: string;
  frame?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);
  if (!src || failed) {
    return <ProductVisual title={title} brand={brand} category={category} frame={frame} className={className} />;
  }
  return (
    // Product images come from imported URLs or files, so a plain img is used.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={`${brand} ${title}`}
      className={`${className} object-contain object-center ${/\bbg-/.test(className) ? "" : "bg-[#f7f7f7]"}`}
      onError={() => setFailed(true)}
    />
  );
}
