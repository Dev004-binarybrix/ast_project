import { PAGE_SIZE, PAGE_SIZE_OPTIONS } from "./constants";
import type { CategoryFacet, Filters } from "./search";
import {
  categoryFullySelected,
  childSelected,
  parseSubcategoryKey,
  subcategoryKey,
} from "./category-tree";

export type SearchState = Filters & {
  q: string;
  sort: string;
  view: "grid" | "list";
  page: number;
  perPage: number;
  browse: boolean;
};

function many(value: string | string[] | undefined) {
  if (!value) return [];
  return (Array.isArray(value) ? value : [value]).map((item) => item.trim()).filter(Boolean);
}

export function parseSearchState(
  raw: Record<string, string | string[] | undefined>,
  defaultPerPage = PAGE_SIZE,
): SearchState {
  const view = raw.view === "list" ? "list" : "grid";
  const sort = ["relevance", "name", "sku", "stock"].includes(String(raw.sort)) ? String(raw.sort) : "relevance";
  const page = Math.max(1, Number.parseInt(String(raw.page ?? "1"), 10) || 1);
  const fallback = PAGE_SIZE_OPTIONS.includes(defaultPerPage as (typeof PAGE_SIZE_OPTIONS)[number]) ? defaultPerPage : PAGE_SIZE;
  const requestedPerPage = Number.parseInt(String(raw.perPage ?? fallback), 10);
  const perPage = PAGE_SIZE_OPTIONS.includes(requestedPerPage as (typeof PAGE_SIZE_OPTIONS)[number])
    ? requestedPerPage
    : fallback;
  return {
    q: typeof raw.q === "string" ? raw.q : "",
    brand: many(raw.brand),
    category: many(raw.category),
    subcategory: many(raw.subcategory),
    availability: many(raw.availability),
    color: many(raw.color),
    size: many(raw.size),
    sort,
    view,
    page,
    perPage,
    browse: raw.browse === "1",
  };
}

export function hrefFor(state: SearchState, patch: Partial<SearchState> = {}) {
  const next = { ...state, ...patch };
  if (!("page" in patch)) {
    const changed = (Object.keys(patch) as (keyof SearchState)[]).some((key) => key !== "page");
    if (changed) next.page = 1;
  }
  const params = new URLSearchParams();
  if (next.q.trim()) params.set("q", next.q.trim());
  if (next.browse && !next.q.trim()) params.set("browse", "1");
  for (const key of ["brand", "category", "subcategory", "availability", "color", "size"] as const) {
    for (const value of next[key]) params.append(key, value);
  }
  if (next.sort !== "relevance") params.set("sort", next.sort);
  if (next.view === "list") params.set("view", "list");
  if (next.perPage !== PAGE_SIZE) params.set("perPage", String(next.perPage));
  if (next.page > 1) params.set("page", String(next.page));
  const query = params.toString();
  return query ? `/results?${query}` : "/results";
}

export function toggleFilter(state: SearchState, key: keyof Filters, value: string) {
  const current = new Set(state[key]);
  if (current.has(value)) current.delete(value);
  else current.add(value);
  return hrefFor(state, { [key]: [...current], page: 1 });
}

function withoutCategoryBranch(state: SearchState, node: CategoryFacet) {
  const childNames = new Set(node.children.map((child) => child.value));
  return {
    category: state.category.filter((value) => value !== node.value),
    subcategory: state.subcategory.filter((value) => {
      const parsed = parseSubcategoryKey(value);
      if (parsed.category) return parsed.category !== node.value;
      return !childNames.has(parsed.subcategory);
    }),
  };
}

export function toggleCategoryParent(state: SearchState, node: CategoryFacet) {
  const branch = withoutCategoryBranch(state, node);
  if (categoryFullySelected(node, state.category, state.subcategory)) {
    return hrefFor(state, { ...branch, page: 1 });
  }
  return hrefFor(state, { category: [...branch.category, node.value], subcategory: branch.subcategory, page: 1 });
}

export function toggleCategoryChild(state: SearchState, node: CategoryFacet, child: string) {
  const branch = withoutCategoryBranch(state, node);
  const fully = categoryFullySelected(node, state.category, state.subcategory);
  const on = childSelected(node.value, child, state.category, state.subcategory);
  let selectedChildren = node.children
    .filter((item) => childSelected(node.value, item.value, state.category, state.subcategory))
    .map((item) => item.value);

  if (fully) selectedChildren = node.children.map((item) => item.value);
  if (on) selectedChildren = selectedChildren.filter((value) => value !== child);
  else if (!selectedChildren.includes(child)) selectedChildren = [...selectedChildren, child];

  if (selectedChildren.length === node.children.length && node.children.length > 0) {
    return hrefFor(state, { category: [...branch.category, node.value], subcategory: branch.subcategory, page: 1 });
  }
  return hrefFor(state, {
    category: branch.category,
    subcategory: [...branch.subcategory, ...selectedChildren.map((value) => subcategoryKey(node.value, value))],
    page: 1,
  });
}
