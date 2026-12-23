"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CATEGORY_TONES } from "@/lib/constants";

const FRAMES = ["front", "angle", "detail", "side"] as const;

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
  const tone = CATEGORY_TONES[category] ?? { from: "#e8e8e8", to: "#c8c8c8", ink: "#242424" };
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
      className={`${className} object-contain bg-[#f7f7f7]`}
      onError={() => setFailed(true)}
    />
  );
}

export function ProductMedia({
  title,
  brand,
  category,
  images = [],
  size = "card",
  href,
}: {
  title: string;
  brand: string;
  category: string;
  images?: string[];
  size?: "card" | "row" | "hero";
  href?: string;
}) {
  const photos = images.filter(Boolean);
  const frames = photos.length ? photos : FRAMES;
  const [frame, setFrame] = useState(0);
  const [zoom, setZoom] = useState(false);
  const height = size === "hero" ? "h-[360px]" : size === "row" ? "h-20 w-28" : "h-44";
  const current = photos[frame] ?? photos[0];

  return (
    <>
      <div className={`relative overflow-hidden bg-[#f3f3f3] ${size === "row" ? "shrink-0 rounded-[4px]" : ""}`}>
        <ProductPhoto src={current} title={title} brand={brand} category={category} frame={frame} className={`${height} w-full`} />
        {href ? <Link href={href} className="absolute inset-0 z-[1]" aria-label={title} /> : null}
        {size !== "row" ? (
          <>
            <span className="absolute left-2 top-2 rounded-[2px] bg-[#3b3b3b] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
              {brand}
            </span>
            <button
              type="button"
              className="absolute right-2 top-2 z-10 grid h-6 w-6 place-items-center rounded-full bg-white/95 shadow-sm"
              aria-label="Zoom image"
              onClick={() => setZoom(true)}
            >
              <ZoomIcon />
            </button>
            <div className="absolute bottom-2 left-0 right-0 z-10 flex items-center justify-center gap-2">
              <button
                type="button"
                className="relative z-10 grid h-5 w-5 place-items-center text-sm text-[#242424]"
                aria-label="Previous image"
                onClick={() => setFrame((value) => (value + frames.length - 1) % frames.length)}
              >
                ‹
              </button>
              {frames.map((name, index) => (
                <button
                  key={`${name}-${index}`}
                  type="button"
                  aria-label={`Image ${index + 1}`}
                  className={`relative z-10 h-1.5 w-1.5 rounded-full ${index === frame ? "bg-[#242424]" : "bg-[#c8c8c8]"}`}
                  onClick={() => setFrame(index)}
                />
              ))}
              <button
                type="button"
                className="relative z-10 grid h-5 w-5 place-items-center text-sm text-[#242424]"
                aria-label="Next image"
                onClick={() => setFrame((value) => (value + 1) % frames.length)}
              >
                ›
              </button>
            </div>
          </>
        ) : (
          <span className="absolute left-1 top-1 rounded-[4px] bg-white/95 px-1.5 py-px text-[10px] font-semibold">{brand}</span>
        )}
      </div>
      {zoom ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-6" role="dialog" aria-modal="true" aria-label="Image zoom">
          <button type="button" className="absolute right-5 top-5 rounded-[4px] bg-white px-3 py-1.5 text-sm" onClick={() => setZoom(false)}>
            Close
          </button>
          <div className="w-full max-w-3xl overflow-hidden rounded-[4px] bg-white shadow-xl">
            <ProductPhoto src={current} title={title} brand={brand} category={category} frame={frame} className="h-[70vh] w-full" />
          </div>
        </div>
      ) : null}
    </>
  );
}

function ZoomIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="7" cy="7" r="4.25" fill="none" stroke="#242424" strokeWidth="1.4" />
      <path d="M10.2 10.2L13 13" stroke="#242424" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
