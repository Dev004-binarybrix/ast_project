"use client";

import { useState } from "react";
import { ImageLightbox } from "./image-lightbox";
import { ProductPhoto } from "./product-photo";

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
      <div className="relative overflow-hidden rounded-[8px] border border-[#e6e6e6] bg-white">
        <button
          type="button"
          className="block w-full cursor-zoom-in"
          aria-label={`View images for ${title}`}
          onClick={() => setZoom(true)}
        >
          <ProductPhoto src={current} title={title} brand={brand} category={category} frame={typeof frames[frame] === "number" ? frame : 0} className="h-[380px] w-full bg-white" />
        </button>
        <span className="pointer-events-none absolute left-3 top-3 rounded-[2px] bg-[#2b2b2b] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
          {brand}
        </span>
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
        <button
          type="button"
          className="absolute bottom-2.5 right-2.5 z-10 inline-flex items-center gap-1.5 rounded-[6px] border border-[#d8d8d8] bg-white px-2 py-1 text-xs font-medium text-[#0f4c81] shadow-sm hover:bg-[#f8f8f8]"
          aria-label={`Click to enlarge images for ${title}`}
          onClick={() => setZoom(true)}
        >
          <svg viewBox="0 0 20 20" className="h-3 w-3" aria-hidden="true">
            <circle cx="8.5" cy="8.5" r="5.25" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="M12.4 12.4 17 17" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M8.5 6.2v4.6M6.2 8.5h4.6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span className="text-xs leading-4">Click to enlarge</span>
        </button>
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
        <ImageLightbox
          title={title}
          brand={brand}
          category={category}
          photos={photos}
          count={frames.length}
          frame={frame}
          onFrameChange={setFrame}
          onClose={() => setZoom(false)}
        />
      ) : null}
    </div>
  );
}
