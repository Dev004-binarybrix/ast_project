"use client";

import { useState } from "react";
import { ProductPhoto } from "./product-visual";

const PLACEHOLDER_FRAMES = [0, 1, 2, 3, 4, 5];

export function ProductGallery({
  title,
  brand,
  category,
  images = [],
}: {
  title: string;
  brand: string;
  category: string;
  images?: string[];
}) {
  const photos = images.filter(Boolean);
  const frames = photos.length ? photos : PLACEHOLDER_FRAMES;
  const [frame, setFrame] = useState(0);
  const [zoom, setZoom] = useState(false);
  const current = photos[frame] ?? photos[0];

  return (
    <div>
      <div className="relative overflow-hidden rounded-[4px] border border-[#ececec] bg-[#f7f7f7]">
        <ProductPhoto src={current} title={title} brand={brand} category={category} frame={typeof frames[frame] === "number" ? frame : 0} className="h-[340px] w-full" />
        <span className="absolute left-3 top-3 rounded-[2px] bg-[#2b2b2b] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
          {brand}
        </span>
        <button
          type="button"
          className="absolute right-3 top-3 z-10 grid h-7 w-7 place-items-center rounded-full bg-white shadow-sm"
          aria-label="Zoom image"
          onClick={() => setZoom(true)}
        >
          <ZoomIcon />
        </button>
        {frames.length > 1 ? (
          <>
            <button
              type="button"
              className="absolute left-2 top-1/2 z-10 grid h-8 w-8 -translate-y-1/2 place-items-center text-xl text-[#616161]"
              aria-label="Previous image"
              onClick={() => setFrame((value) => (value + frames.length - 1) % frames.length)}
            >
              ‹
            </button>
            <button
              type="button"
              className="absolute right-2 top-1/2 z-10 grid h-8 w-8 -translate-y-1/2 place-items-center text-xl text-[#616161]"
              aria-label="Next image"
              onClick={() => setFrame((value) => (value + 1) % frames.length)}
            >
              ›
            </button>
          </>
        ) : null}
      </div>
      <div className={`mt-2 grid gap-2 ${frames.length > 6 ? "grid-cols-4 sm:grid-cols-8" : frames.length > 4 ? "grid-cols-6" : "grid-cols-4"}`}>
        {frames.map((item, index) => (
          <button
            key={`${item}-${index}`}
            type="button"
            aria-label={`Show image ${index + 1}`}
            aria-pressed={frame === index}
            className={`overflow-hidden rounded-[3px] border bg-[#f7f7f7] ${frame === index ? "border-[#242424]" : "border-[#e1e1e1]"}`}
            onClick={() => setFrame(index)}
          >
            <ProductPhoto
              src={photos[index]}
              title={title}
              brand={brand}
              category={category}
              frame={index}
              className="h-14 w-full"
            />
          </button>
        ))}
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
    </div>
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
