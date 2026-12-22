import type { Filters } from "./search";

export type SearchState = Filters & {
  q: string;
  sort: string;
  view: "grid" | "list";
  page: number;
  browse: boolean;
};

function many(value: string | string[] | undefined) {
  if (!value) return [];
  return (Array.isArray(value) ? value : [value]).map((item) => item.trim()).filter(Boolean);
}

export function parseSearchState(raw: Record<string, string | string[] | undefined>): SearchState {
  const view = raw.view === "list" ? "list" : "grid";
  const sort = ["relevance", "name", "sku", "stock"].includes(String(raw.sort)) ? String(raw.sort) : "relevance";
  const page = Math.max(1, Number.parseInt(String(raw.page ?? "1"), 10) || 1);
  return {
    q: typeof raw.q === "string" ? raw.q : "",
    brand: many(raw.brand),
    category: many(raw.category),
    availability: many(raw.availability),
    color: many(raw.color),
    size: many(raw.size),
    sort,
    view,
    page,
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
  for (const key of ["brand", "category", "availability", "color", "size"] as const) {
    for (const value of next[key]) params.append(key, value);
  }
  if (next.sort !== "relevance") params.set("sort", next.sort);
  if (next.view === "list") params.set("view", "list");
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
