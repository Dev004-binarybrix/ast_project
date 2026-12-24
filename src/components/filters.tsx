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

function Chevron({ open, className = "" }: { open: boolean; className?: string }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={`shrink-0 transition-transform ${open ? "rotate-90" : ""} ${className}`}
    >
      <path d="M6 3.5L11 8L6 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Check({ on, partial }: { on: boolean; partial?: boolean }) {
  return (
    <span
      className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[3px] border ${
        on || partial ? "border-[#0f6cbd] bg-[#0f6cbd] text-white" : "border-[#8a8a8a] bg-white"
      }`}
    >
      {on ? (
        <svg width="11" height="11" viewBox="0 0 10 10" aria-hidden="true">
          <path d="M1.5 5.2L3.8 7.4L8.5 2.4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      ) : partial ? (
        <span className="block h-0.5 w-2.5 bg-white" />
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
    <button
      type="button"
      onClick={onToggle}
      className="mt-1 inline-flex min-h-9 items-center rounded-[4px] px-2 text-sm font-medium text-[#0f6cbd] hover:bg-[#eef6fc]"
    >
      {expanded ? "Hide More" : "View more"}
    </button>
  );
}

function SectionToggle({
  title,
  open,
  onToggle,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={onToggle}
      className="flex min-h-11 w-full items-center justify-between gap-3 rounded-[4px] px-2 text-left hover:bg-[#f0f0f0]"
    >
      <span className="text-sm font-semibold text-[#242424]">{title}</span>
      <span className="grid h-8 w-8 place-items-center rounded-[4px] text-[#424242]">
        <Chevron open={open} />
      </span>
    </button>
  );
}

function FilterRow({
  href,
  on,
  partial,
  label,
  count,
  title,
}: {
  href: string;
  on: boolean;
  partial?: boolean;
  label: string;
  count: number;
  title?: string;
}) {
  return (
    <Link
      href={href}
      aria-pressed={on}
      title={title}
      className={`flex min-h-9 items-center gap-2.5 rounded-[4px] px-2 text-sm ${
        on || partial ? "bg-[#eef6fc] text-[#0f4c81]" : "text-[#242424] hover:bg-[#f0f0f0]"
      }`}
    >
      <Check on={on} partial={partial} />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <span className="tabular-nums text-xs text-[#8a8a8a]">({count})</span>
    </Link>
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
    <section className="border-t border-[#ececec] pt-1">
      <SectionToggle title={title} open={open} onToggle={() => setOpen((value) => !value)} />
      {open ? (
        <div className="px-1 pb-2">
          {note ? <p className="mb-1 px-2 text-xs text-[#8a8a8a]">{note}</p> : null}
          <ul className="space-y-0.5">
            {shown.map((item) => (
              <li key={item.value}>
                <FilterRow
                  href={toggleFilter(state, facet, item.value)}
                  on={selected.includes(item.value)}
                  label={label ? label(item.value) : item.value}
                  count={item.count}
                />
              </li>
            ))}
          </ul>
          <MoreToggle total={facets.length} expanded={showAll} onToggle={() => setShowAll((value) => !value)} />
          {children}
        </div>
      ) : null}
    </section>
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
    <section className="border-t border-[#ececec] pt-1">
      <SectionToggle title="Category" open={open} onToggle={() => setOpen((value) => !value)} />
      {open ? (
        <div className="px-1 pb-2">
          <ul className="space-y-0.5" role="tree" aria-label="Category tree">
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
                  <div className="flex items-center gap-0.5">
                    {node.children.length > 0 ? (
                      <button
                        type="button"
                        aria-label={showChildren ? `Collapse ${node.value}` : `Expand ${node.value}`}
                        aria-expanded={showChildren}
                        onClick={() => setExpanded((current) => ({ ...current, [node.value]: !showChildren }))}
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-[4px] text-[#424242] hover:bg-[#ececec]"
                      >
                        <Chevron open={showChildren} />
                      </button>
                    ) : (
                      <span className="inline-block h-9 w-9 shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <FilterRow
                        href={toggleCategoryParent(state, node)}
                        on={full}
                        partial={partial}
                        label={node.value}
                        count={node.count}
                      />
                    </div>
                  </div>
                  {showChildren && node.children.length > 0 ? (
                    <div className="mb-1 ml-9 border-l border-[#e1e1e1] pl-2">
                      <ul className="space-y-0.5" role="group">
                        {shownChildren.map((child) => {
                          const on = childSelected(node.value, child.value, state.category, state.subcategory);
                          return (
                            <li key={`${node.value}-${child.value}`} role="treeitem" aria-selected={on}>
                              <FilterRow
                                href={toggleCategoryChild(state, node, child.value)}
                                on={on}
                                label={child.value}
                                count={child.count}
                                title={child.value}
                              />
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
        </div>
      ) : null}
    </section>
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
  const [mobileOpen, setMobileOpen] = useState(false);
  const active = state.brand.length + state.category.length + state.subcategory.length + state.availability.length + state.color.length + state.size.length;
  return (
    <div>
      <button
        type="button"
        aria-expanded={mobileOpen}
        onClick={() => setMobileOpen((value) => !value)}
        className="flex min-h-12 w-full items-center justify-between gap-3 px-4 text-left lg:hidden"
      >
        <span className="text-sm font-semibold text-[#242424]">
          Filters{active > 0 ? ` (${active})` : ""}
        </span>
        <span className="grid h-9 w-9 place-items-center rounded-[4px] text-[#424242]">
          <Chevron open={mobileOpen} />
        </span>
      </button>
      <div className={`${mobileOpen ? "block" : "hidden"} space-y-1 px-3 pb-4 lg:block lg:px-3 lg:pt-3`}>
        <div className="hidden items-center justify-between px-2 pb-2 lg:flex">
          <h2 className="text-sm font-semibold text-[#242424]">Filters</h2>
          {active > 0 ? (
            <Link href={hrefFor(state, { brand: [], category: [], subcategory: [], availability: [], color: [], size: [], page: 1 })} className="inline-flex min-h-8 items-center rounded-[4px] px-2 text-sm font-medium text-[#0f6cbd] hover:bg-[#eef6fc]">
              Clear all
            </Link>
          ) : null}
        </div>
        {active > 0 ? (
          <div className="flex items-center justify-between px-2 pb-1 lg:hidden">
            <p className="text-xs text-[#616161]">{active} selected</p>
            <Link href={hrefFor(state, { brand: [], category: [], subcategory: [], availability: [], color: [], size: [], page: 1 })} className="inline-flex min-h-8 items-center rounded-[4px] px-2 text-sm font-medium text-[#0f6cbd] hover:bg-[#eef6fc]">
              Clear all
            </Link>
          </div>
        ) : null}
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
              <p className="px-1 pb-1 text-xs font-semibold text-[#242424]">Stock by location</p>
              <ul>
                {locationTotals.map((row) => (
                  <li key={row.location} className="flex items-center justify-between px-1 py-1 text-xs text-[#424242]">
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
    </div>
  );
}
