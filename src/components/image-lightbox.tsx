"use client";

import { useEffect } from "react";
import { ProductPhoto } from "./product-photo";

export function ImageLightbox({
  title,
  brand,
  category,
  photos,
  count,
  frame,
  onFrameChange,
  onClose,
}: {
  title: string;
  brand: string;
  category: string;
  photos: string[];
  count: number;
  frame: number;
  onFrameChange: (index: number) => void;
  onClose: () => void;
}) {
  const total = Math.max(count, 1);
  const current = photos[frame] ?? photos[0];

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (total < 2) return;
      if (event.key === "ArrowLeft") onFrameChange((frame + total - 1) % total);
      if (event.key === "ArrowRight") onFrameChange((frame + 1) % total);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [frame, onClose, onFrameChange, total]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black/90 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${brand} ${title} images`}
      onClick={onClose}
    >
      <div className="mb-3 flex items-center justify-between gap-3 text-white" onClick={(event) => event.stopPropagation()}>
        <p className="min-w-0 truncate text-sm">
          {title}
          {total > 1 ? <span className="ml-2 text-white/70">{frame + 1} of {total}</span> : null}
        </p>
        <button type="button" className="rounded-[4px] bg-white px-3 py-1.5 text-sm text-[#242424]" onClick={onClose}>
          Close
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center" onClick={(event) => event.stopPropagation()}>
        {total > 1 ? (
          <button
            type="button"
            className="absolute left-0 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/95 text-2xl text-[#242424] shadow-sm sm:left-2"
            aria-label="Previous image"
            onClick={() => onFrameChange((frame + total - 1) % total)}
          >
            ‹
          </button>
        ) : null}
        <div className="w-full max-w-4xl overflow-hidden rounded-[4px] bg-white shadow-xl">
          <ProductPhoto
            src={current}
            title={title}
            brand={brand}
            category={category}
            frame={frame}
            className="h-[min(62vh,560px)] w-full"
          />
        </div>
        {total > 1 ? (
          <button
            type="button"
            className="absolute right-0 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/95 text-2xl text-[#242424] shadow-sm sm:right-2"
            aria-label="Next image"
            onClick={() => onFrameChange((frame + 1) % total)}
          >
            ›
          </button>
        ) : null}
      </div>
      {total > 1 ? (
        <div className="mt-3 flex justify-center gap-2 overflow-x-auto pb-1" onClick={(event) => event.stopPropagation()}>
          {Array.from({ length: total }, (_, index) => (
            <button
              key={index}
              type="button"
              aria-label={`Show image ${index + 1}`}
              aria-pressed={frame === index}
              className={`h-14 w-16 shrink-0 overflow-hidden rounded-[3px] border bg-white ${frame === index ? "border-white" : "border-white/30"}`}
              onClick={() => onFrameChange(index)}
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
      ) : null}
    </div>
  );
}
