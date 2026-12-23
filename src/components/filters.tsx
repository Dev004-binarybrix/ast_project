"use client";

import Link from "next/link";
import { useState } from "react";
import {
  categoryFullySelected,
  categoryPartlySelected,
  childSelected,
} from "@/lib/category-tree";
import { hrefFor, toggleCategoryChild, toggleCategoryParent, toggleFilter, type SearchState } from "@/lib/query";
import { locationLabel } from "@/lib/locations";
import type { CategoryFacet, Facet } from "@/lib/search";

const FILTER_PREVIEW = 10;

function Check({ on, partial }: { on: boolean; partial?: boolean }) {
  return (
    <span className={`grid h-3.5 w-3.5 place-items-center rounded-[2px] border ${on || partial ? "border-[#0f6cbd] bg-[#0f6cbd] text-white" : "border-[#8a8a8a] bg-white"}`}>
      {on ? (
        <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true">
          <path d="M1.5 5.2L3.8 7.4L8.5 2.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      ) : partial ? (
        <span className="block h-0.5 w-2 bg-white" />
      ) : null}
    </span>
  );
}

function visibleItems<T>(items: T[], expanded: boolean, isSelected: (item: T) => boolean) {
  if (expanded || items.length <= FILTER_PREVIEW) return items;
  const preview = items.slice(0, FILTER_PREVIEW);
  const extraSelected = items.slice(FILTER_PREVIEW).filter(isSelected);
  return [...preview, ...extraSelected];
}

function MoreToggle({
  total,
  expanded,
  onToggle,
}: {
  total: number;
  expanded: boolean;
  onToggle: () => void;
}) {
  if (total <= FILTER_PREVIEW) return null;
  return (
    <button type="button" onClick={onToggle} className="mt-2 text-xs font-medium text-[#0f6cbd] hover:underline">
      {expanded ? "Hide More" : "View more"}
    </button>
  );
}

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
  facet: "brand" | "category" | "subcategory" | "availability" | "color" | "size";
  label?: (value: string) => string;
  note?: string;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);
  const [showAll, setShowAll] = useState(false);
  if (facets.length === 0) return null;
  const shown = visibleItems(facets, showAll, (item) => selected.includes(item.value));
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
            {shown.map((item) => {
              const on = selected.includes(item.value);
              return (
                <li key={item.value}>
                  <Link
                    href={toggleFilter(state, facet, item.value)}
                    aria-pressed={on}
                    className="flex items-center gap-2 text-sm text-[#242424]"
                  >
                    <Check on={on} />
                    <span className="min-w-0 flex-1 truncate">{label ? label(item.value) : item.value}</span>
                    <span className="tabular-nums text-xs text-[#8a8a8a]">({item.count})</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <MoreToggle total={facets.length} expanded={showAll} onToggle={() => setShowAll((value) => !value)} />
          {children}
        </>
      ) : null}
    </fieldset>
  );
}

function CategoryTree({ tree, state }: { tree: CategoryFacet[]; state: SearchState }) {
  const [open, setOpen] = useState(true);
  const [showAllParents, setShowAllParents] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      tree.map((node) => [
        node.value,
        categoryFullySelected(node, state.category, state.subcategory) ||
          categoryPartlySelected(node, state.category, state.subcategory),
      ]),
    ),
  );
  const [showAllChildren, setShowAllChildren] = useState<Record<string, boolean>>({});
  if (tree.length === 0) return null;
  const shownParents = visibleItems(
    tree,
    showAllParents,
    (node) =>
      categoryFullySelected(node, state.category, state.subcategory) ||
      categoryPartlySelected(node, state.category, state.subcategory),
  );
  return (
    <fieldset>
      <button type="button" onClick={() => setOpen((value) => !value)} className="mb-2 flex w-full items-center justify-between text-left">
        <legend className="text-sm font-semibold text-[#242424]">Category</legend>
        <span className="text-[10px] text-[#616161]" aria-hidden="true">{open ? "▴" : "▾"}</span>
      </button>
      {open ? (
        <>
          <ul className="space-y-1.5" role="tree" aria-label="Category tree">
            {shownParents.map((node) => {
              const full = categoryFullySelected(node, state.category, state.subcategory);
              const partial = categoryPartlySelected(node, state.category, state.subcategory);
              const showChildren = expanded[node.value] ?? false;
              const childrenOpen = showAllChildren[node.value] ?? false;
              const shownChildren = visibleItems(node.children, childrenOpen, (child) =>
                childSelected(node.value, child.value, state.category, state.subcategory),
              );
              return (
                <li key={node.value} role="treeitem" aria-expanded={node.children.length ? showChildren : undefined} aria-selected={full}>
                  <div className="flex items-center gap-1">
                    {node.children.length > 0 ? (
                      <button
                        type="button"
                        aria-label={showChildren ? `Collapse ${node.value}` : `Expand ${node.value}`}
                        onClick={() => setExpanded((current) => ({ ...current, [node.value]: !showChildren }))}
                        className="grid h-4 w-4 shrink-0 place-items-center text-[10px] text-[#616161]"
                      >
                        {showChildren ? "▾" : "▸"}
                      </button>
                    ) : (
                      <span className="inline-block w-4 shrink-0" />
                    )}
                    <Link
                      href={toggleCategoryParent(state, node)}
                      aria-pressed={full}
                      className="flex min-w-0 flex-1 items-center gap-2 text-sm text-[#242424]"
                    >
                      <Check on={full} partial={partial} />
                      <span className="min-w-0 flex-1 truncate font-medium">{node.value}</span>
                      <span className="tabular-nums text-xs text-[#8a8a8a]">({node.count})</span>
                    </Link>
                  </div>
                  {showChildren && node.children.length > 0 ? (
                    <div className="mt-1 border-l border-[#e1e1e1] ml-2 pl-3">
                      <ul className="space-y-1" role="group">
                        {shownChildren.map((child) => {
                          const on = childSelected(node.value, child.value, state.category, state.subcategory);
                          return (
                            <li key={`${node.value}-${child.value}`} role="treeitem" aria-selected={on}>
                              <Link
                                href={toggleCategoryChild(state, node, child.value)}
                                aria-pressed={on}
                                className="flex items-center gap-2 text-sm text-[#424242]"
                              >
                                <Check on={on} />
                                <span className="min-w-0 flex-1 truncate" title={child.value}>{child.value}</span>
                                <span className="tabular-nums text-xs text-[#8a8a8a]">({child.count})</span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                      <MoreToggle
                        total={node.children.length}
                        expanded={childrenOpen}
                        onToggle={() => setShowAllChildren((current) => ({ ...current, [node.value]: !childrenOpen }))}
                      />
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
          <MoreToggle total={tree.length} expanded={showAllParents} onToggle={() => setShowAllParents((value) => !value)} />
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
    subcategory: Facet[];
    categoryTree: CategoryFacet[];
    availability: Facet[];
    color: Facet[];
    size: Facet[];
  };
  branch: string;
  locationTotals: Array<{ location: string; qty: number }>;
}) {
  const active = state.brand.length + state.category.length + state.subcategory.length + state.availability.length + state.color.length + state.size.length;
  return (
    <div className="space-y-5 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[#242424]">Filters</h2>
        {active > 0 ? (
          <Link href={hrefFor(state, { brand: [], category: [], subcategory: [], availability: [], color: [], size: [], page: 1 })} className="text-xs font-medium text-[#0f6cbd]">
            Clear all
          </Link>
        ) : null}
      </div>
      <Group title="Brand" facets={facets.brand} selected={state.brand} state={state} facet="brand" />
      <CategoryTree tree={facets.categoryTree} state={state} />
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
