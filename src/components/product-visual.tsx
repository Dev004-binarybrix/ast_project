"use client";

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
}: {
  title: string;
  brand: string;
  category: string;
  images?: string[];
  size?: "card" | "row" | "hero";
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
        <button
          type="button"
          className="block w-full cursor-zoom-in"
          aria-label={`View images for ${title}`}
          onClick={() => setZoom(true)}
        >
          <ProductPhoto src={current} title={title} brand={brand} category={category} frame={frame} className={`${height} w-full`} />
        </button>
        {size !== "row" ? (
          <>
            <span className="pointer-events-none absolute left-2 top-2 rounded-[2px] bg-[#3b3b3b] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
              {brand}
            </span>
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
