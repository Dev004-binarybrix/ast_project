"use client";

import Link from "next/link";
import { useState } from "react";
import { hrefFor, toggleFilter, type SearchState } from "@/lib/query";
import { locationLabel } from "@/lib/locations";
import type { Facet } from "@/lib/search";

function Group({
  title,
  facets,
  selected,
  state,
  facet,
  label,
  note,
  children,
}: {
  title: string;
  facets: Facet[];
  selected: string[];
  state: SearchState;
  facet: "brand" | "category" | "availability" | "color" | "size";
  label?: (value: string) => string;
  note?: string;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);
  if (facets.length === 0) return null;
  return (
    <fieldset>
      <button type="button" onClick={() => setOpen((value) => !value)} className="mb-2 flex w-full items-center justify-between text-left">
        <legend className="text-sm font-semibold text-[#242424]">{title}</legend>
        <span className="text-[10px] text-[#616161]" aria-hidden="true">{open ? "▴" : "▾"}</span>
      </button>
      {open ? (
        <>
          {note ? <p className="mb-2 text-[11px] text-[#8a8a8a]">{note}</p> : null}
          <ul className="space-y-1.5">
            {facets.map((item) => {
              const on = selected.includes(item.value);
              return (
                <li key={item.value}>
                  <Link
                    href={toggleFilter(state, facet, item.value)}
                    aria-pressed={on}
                    className="flex items-center gap-2 text-sm text-[#242424]"
                  >
                    <span className={`grid h-3.5 w-3.5 place-items-center rounded-[2px] border ${on ? "border-[#0f6cbd] bg-[#0f6cbd] text-white" : "border-[#8a8a8a] bg-white"}`}>
                      {on ? (
                        <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true">
                          <path d="M1.5 5.2L3.8 7.4L8.5 2.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                        </svg>
                      ) : null}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{label ? label(item.value) : item.value}</span>
                    <span className="tabular-nums text-xs text-[#8a8a8a]">({item.count})</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {children}
        </>
      ) : null}
    </fieldset>
  );
}

export function Filters({
  state,
  facets,
  branch,
  locationTotals,
}: {
  state: SearchState;
  facets: {
    brand: Facet[];
    category: Facet[];
    availability: Facet[];
    color: Facet[];
    size: Facet[];
  };
  branch: string;
  locationTotals: Array<{ location: string; qty: number }>;
}) {
  const active = state.brand.length + state.category.length + state.availability.length + state.color.length + state.size.length;
  return (
    <div className="space-y-5 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[#242424]">Filters</h2>
        {active > 0 ? (
          <Link href={hrefFor(state, { brand: [], category: [], availability: [], color: [], size: [], page: 1 })} className="text-xs font-medium text-[#0f6cbd]">
            Clear all
          </Link>
        ) : null}
      </div>
      <Group title="Brand" facets={facets.brand} selected={state.brand} state={state} facet="brand" />
      <Group title="Category" facets={facets.category} selected={state.category} state={state} facet="category" />
      <Group
        title="Availability"
        facets={facets.availability}
        selected={state.availability}
        state={state}
        facet="availability"
        label={(value) => (value === branch ? `${locationLabel(value)} (your branch)` : locationLabel(value))}
      >
        {state.availability.length > 0 ? (
          <div className="mt-3 rounded-[4px] border border-[#e1e1e1] bg-white p-2">
            <p className="px-1 pb-1 text-[11px] font-semibold text-[#242424]">Stock by location</p>
            <ul>
              {locationTotals.map((row) => (
                <li key={row.location} className="flex items-center justify-between px-1 py-0.5 text-xs text-[#424242]">
                  <span className="flex items-center gap-1.5">
                    <span className={`h-1.5 w-1.5 rounded-full ${row.location === branch ? "bg-[#0f6cbd]" : "bg-[#8a8a8a]"}`} />
                    {row.location === branch ? `${locationLabel(row.location)} (your branch)` : locationLabel(row.location)}
                  </span>
                  <span className="tabular-nums">{row.qty}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </Group>
      <Group title="Color" facets={facets.color} selected={state.color} state={state} facet="color" note="Extra filter, built from the data" />
      <Group title="Size" facets={facets.size} selected={state.size} state={state} facet="size" note="Extra filter, built from the data" />
    </div>
  );
}
