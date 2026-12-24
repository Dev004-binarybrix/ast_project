"use client";

import Link from "next/link";
import { useState } from "react";
import { ImageLightbox } from "./image-lightbox";
import { ProductPhoto, ProductVisual } from "./product-photo";

export { ProductPhoto, ProductVisual };

const FRAMES = ["front", "angle", "detail", "side"] as const;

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
  const frameClass = size === "hero" ? "h-[360px] w-full" : size === "row" ? "h-24 w-24" : "aspect-square w-full";
  const current = photos[frame] ?? photos[0];

  return (
    <>
      <div className={`relative overflow-hidden bg-[#f3f3f3] ${frameClass} ${size === "row" ? "shrink-0 rounded-[4px]" : ""}`}>
        {href ? (
          <Link href={href} className="block h-full w-full" aria-label={`View details for ${title}`}>
            <ProductPhoto src={current} title={title} brand={brand} category={category} frame={frame} className="h-full w-full" />
          </Link>
        ) : (
          <button
            type="button"
            className="block h-full w-full cursor-zoom-in"
            aria-label={`View images for ${title}`}
            onClick={() => setZoom(true)}
          >
            <ProductPhoto src={current} title={title} brand={brand} category={category} frame={frame} className="h-full w-full" />
          </button>
        )}
        {size !== "row" ? (
          <>
            <span className="pointer-events-none absolute left-2 top-2 rounded-[2px] bg-[#3b3b3b] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
              {brand}
            </span>
            {href && size === "card" ? (
              <button
                type="button"
                className="absolute bottom-8 right-2 z-10 inline-flex items-center gap-1.5 rounded-[6px] border border-[#d8d8d8] bg-white px-2 py-1 text-xs font-medium text-[#0f4c81] shadow-sm hover:bg-[#f8f8f8]"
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
            ) : null}
            {frames.length > 1 ? (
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
            ) : null}
          </>
        ) : (
          <span className="pointer-events-none absolute left-1 top-1 rounded-[4px] bg-white/95 px-1.5 py-px text-[10px] font-semibold">{brand}</span>
        )}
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
    </>
  );
}
