"use client";

export function CarouselArrow({
  direction,
  onClick,
  className = "",
}: {
  direction: "prev" | "next";
  onClick: () => void;
  className?: string;
}) {
  const previous = direction === "prev";
  return (
    <button
      type="button"
      aria-label={previous ? "Previous image" : "Next image"}
      onClick={onClick}
      className={`grid h-11 w-11 place-items-center rounded-full border border-black/10 bg-white text-[#242424] shadow-[0_4px_14px_rgba(0,0,0,0.18)] hover:bg-[#f7f7f7] ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
        {previous ? (
          <path d="M14.5 5.5 8 12l6.5 6.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <path d="M9.5 5.5 16 12l-6.5 6.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        )}
      </svg>
    </button>
  );
}
