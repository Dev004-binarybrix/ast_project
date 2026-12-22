"use client";

import { useState } from "react";
import { totalStock } from "@/lib/format";
import { locationLabel, stockDot, stockLocationOrder } from "@/lib/locations";
import type { StockLocation } from "@/lib/types";

export function StockFlyout({
  stock,
  branch,
  align = "left",
  variant = "default",
}: {
  stock: Record<StockLocation, number>;
  branch: string;
  align?: "left" | "right";
  variant?: "default" | "card";
}) {
  const [open, setOpen] = useState(false);
  const total = totalStock(stock);
  const branchQty = stock[branch as StockLocation] ?? 0;
  const rows = stockLocationOrder();

  return (
    <div className={`relative ${open ? "z-40" : ""}`}>
      {variant === "card" ? (
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[13px] text-[#242424]">
            <span className={`h-2 w-2 rounded-full ${branchQty > 0 ? "bg-[#1a7f1a]" : "bg-[#c4314b]"}`} />
            {branchQty > 0 ? `In stock (${branchQty})` : "Out of stock"}
          </span>
          <button
            type="button"
            className="inline-flex items-center gap-1 text-[#0f6cbd]"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            <span className="text-[13px] font-medium">Locations</span>
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
              <path d="M2 3.5L5 6.5L8 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="inline-flex items-center gap-1 rounded-[4px] px-1 py-0.5 text-[#0f6cbd] hover:bg-[#f0f6fc]"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <span className="text-sm font-semibold">Stock ({total})</span>
          <span aria-hidden="true" className="text-[10px]">{open ? "▴" : "▾"}</span>
        </button>
      )}
      {open ? (
        <div className={`absolute z-40 mt-2 rounded-[10px] bg-white px-4 py-3 shadow-[0_10px_28px_rgba(0,0,0,0.16)] ${variant === "card" ? "left-0 right-0" : `w-[240px] ${align === "right" ? "right-0" : "left-0"}`}`}>
          <p className="mb-2.5 text-[15px] font-semibold text-[#242424]">Stock by location</p>
          <ul className="space-y-2.5">
            {rows.map((location) => {
              const qty = stock[location as StockLocation] ?? 0;
              return (
                <li key={location} className="flex items-center justify-between gap-3 text-[14px] text-[#242424]">
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${stockDot(location, qty)}`} />
                    <span className="truncate">
                      {locationLabel(location)}
                      {location === branch ? " (your branch)" : ""}
                    </span>
                  </span>
                  <span className="tabular-nums">{qty}</span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
