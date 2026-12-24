import Link from "next/link";
import { redirect } from "next/navigation";
import { Filters } from "@/components/filters";
import { Pagination } from "@/components/pagination";
import { ProductCard } from "@/components/product-card";
import { ProductRow } from "@/components/product-row";
import { PerPageSelect } from "@/components/per-page-select";
import { SortSelect } from "@/components/sort-select";
import { StaffHeader } from "@/components/staff-header";
import { PAGE_SIZE_OPTIONS } from "@/lib/constants";
import { getCurrentUser, getWorkingBranch } from "@/lib/current";
import { getUserPerPage, setUserPerPage } from "@/lib/users";
import { subcategoryLabel } from "@/lib/category-tree";
import { hrefFor, parseSearchState } from "@/lib/query";
import { availabilityOrder } from "@/lib/locations";
import { closestTerm, searchCatalogue } from "@/lib/search";
import { recordSearchHistory } from "@/lib/search-history";
import { logMiss } from "@/lib/search-log";

export default async function ResultsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "admin") redirect("/admin/users");

  const raw = await searchParams;
  const savedPerPage = await getUserPerPage(user.id);
  const state = parseSearchState(raw, savedPerPage);
  if (raw.perPage != null && state.perPage !== savedPerPage) {
    await setUserPerPage(user.id, state.perPage);
  }
  const hasScope = Boolean(state.q.trim()) || state.browse || state.category.length || state.subcategory.length || state.brand.length;
  if (!hasScope) redirect("/search");

  const branch = await getWorkingBranch(user.branch);
  if (state.q.trim()) await recordSearchHistory(user.id, state.q.trim());
  const result = await searchCatalogue(state.q, state, branch, state.sort);
  if (state.q.trim() && result.unfilteredTotal === 0) {
    await logMiss({ query: state.q.trim(), userId: user.id, userName: user.name, branch });
  }

  const pages = Math.max(1, Math.ceil(result.total / state.perPage));
  const page = Math.min(state.page, pages);
  const viewState = { ...state, page };
  const slice = result.hits.slice((page - 1) * state.perPage, page * state.perPage);
  const returnTo = hrefFor(viewState);
  const suggestions = result.unfilteredTotal === 0 ? await closestTerm(state.q) : [];
  const sorts = [
    ["relevance", "Sort by: Best match"],
    ["name", "Sort by: Name"],
    ["sku", "Sort by: Part number"],
    ["stock", "Sort by: Stock"],
  ] as const;
  const from = result.total === 0 ? 0 : (page - 1) * state.perPage + 1;
  const to = Math.min(page * state.perPage, result.total);
  const chips = [
    ...state.brand.map((value) => ({ label: `Brand: ${value}`, href: hrefFor(viewState, { brand: state.brand.filter((item) => item !== value), page: 1 }) })),
    ...state.category.map((value) => ({ label: `Category: ${value}`, href: hrefFor(viewState, { category: state.category.filter((item) => item !== value), page: 1 }) })),
    ...state.subcategory.map((value) => ({ label: `Sub-category: ${subcategoryLabel(value)}`, href: hrefFor(viewState, { subcategory: state.subcategory.filter((item) => item !== value), page: 1 }) })),
    ...state.availability.map((value) => ({ label: value, href: hrefFor(viewState, { availability: state.availability.filter((item) => item !== value), page: 1 }) })),
    ...state.color.map((value) => ({ label: `Color: ${value}`, href: hrefFor(viewState, { color: state.color.filter((item) => item !== value), page: 1 }) })),
    ...state.size.map((value) => ({ label: `Size: ${value}`, href: hrefFor(viewState, { size: state.size.filter((item) => item !== value), page: 1 }) })),
  ];
  const locationTotals = availabilityOrder(branch).map((location) => ({
    location,
    qty: result.hits.reduce((sum, hit) => sum + (hit.stock[location as keyof typeof hit.stock] ?? 0), 0),
  }));

  return (
    <div className="min-h-screen bg-[#f5f5f5]">
      <StaffHeader user={user} branch={branch} query={state.q} returnTo={returnTo} />
      {result.unfilteredTotal === 0 ? (
        <main className="mx-auto max-w-xl px-4 py-20 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white text-2xl shadow-sm">⌕</div>
          <h1 className="mt-4 text-2xl font-semibold">{state.q.trim() ? "No parts found" : "The catalogue is empty"}</h1>
          <p className="mt-2 text-[#424242]">
            {state.q.trim() ? (
              <>
                Nothing in the catalogue matches <span className="font-semibold">“{state.q.trim()}”</span>. This search has been logged for the catalogue review.
              </>
            ) : (
              "Ask an administrator to import products before searching or browsing."
            )}
          </p>
          {state.q.trim() && suggestions.length > 0 ? (
            <div className="mt-5">
              <p className="text-sm text-[#616161]">Closest catalogue terms</p>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                {suggestions.map((term) => (
                  <Link key={term} href={`/results?q=${encodeURIComponent(term)}`} className="rounded-full bg-white px-3 py-1 text-sm text-[#0f6cbd] shadow-sm">
                    {term}
                  </Link>
                ))}
              </div>
            </div>
          ) : state.q.trim() ? (
            <p className="mt-4 text-sm text-[#616161]">Try a shorter name, a brand, or a part number.</p>
          ) : null}
          <Link href="/search" className="mt-6 inline-block text-sm font-medium text-[#0f6cbd]">Back to search</Link>
        </main>
      ) : (
        <div className="flex flex-col lg:flex-row">
          <aside className="border-b border-[#e1e1e1] bg-[#fafafa] lg:sticky lg:top-14 lg:max-h-[calc(100vh-3.5rem)] lg:w-[19.5rem] lg:shrink-0 lg:overflow-y-auto lg:border-b-0 lg:border-r">
            <Filters state={viewState} facets={result.facets} branch={branch} locationTotals={locationTotals} />
          </aside>
          <main className="min-w-0 flex-1 px-4 py-4">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-sm text-[#424242]">
                  Showing {from}–{to} of {result.total} {result.total === 1 ? "result" : "results"}
                  {state.q.trim() ? <> for “{state.q.trim()}”</> : null}
                </h1>
                {result.relaxed ? (
                  <p className="text-sm text-[#616161]">No exact match. Showing close matches for typos and synonyms.</p>
                ) : null}
                {chips.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {chips.map((chip) => (
                      <Link key={chip.label} href={chip.href} className="inline-flex items-center gap-1 rounded-full border border-[#d1d1d1] bg-white px-2 py-0.5 text-xs text-[#242424]">
                        {chip.label}
                        <span aria-hidden="true">×</span>
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <PerPageSelect
                  value={state.perPage}
                  options={PAGE_SIZE_OPTIONS.map((value) => ({
                    value,
                    href: hrefFor(viewState, { perPage: value, page: 1 }),
                  }))}
                />
                <SortSelect
                  value={state.sort}
                  options={sorts.map(([value, label]) => ({ value, label, href: hrefFor(viewState, { sort: value, page: 1 }) }))}
                />
                <div className="flex overflow-hidden rounded-[4px] border border-[#d1d1d1] bg-white">
                  <Link href={hrefFor(viewState, { view: "grid", page: 1 })} aria-pressed={state.view === "grid"} aria-label="Grid view" className={`grid h-8 w-8 place-items-center ${state.view === "grid" ? "bg-[#242424] text-white" : "text-[#424242]"}`}>
                    <GridIcon />
                  </Link>
                  <Link href={hrefFor(viewState, { view: "list", page: 1 })} aria-pressed={state.view === "list"} aria-label="List view" className={`grid h-8 w-8 place-items-center border-l border-[#d1d1d1] ${state.view === "list" ? "bg-[#242424] text-white" : "text-[#424242]"}`}>
                    <ListIcon />
                  </Link>
                </div>
              </div>
            </div>
            {slice.length === 0 ? (
              <div className="rounded-[4px] border border-dashed border-[#d1d1d1] bg-white px-6 py-12 text-center">
                <p className="font-semibold">No parts match these filters</p>
                <p className="mt-1 text-sm text-[#616161]">The search found parts, but the selected filters remove all of them.</p>
                <Link href={hrefFor(viewState, { brand: [], category: [], subcategory: [], availability: [], color: [], size: [], page: 1 })} className="mt-3 inline-block text-sm font-medium text-[#0f6cbd]">
                  Clear filters
                </Link>
              </div>
            ) : state.view === "list" ? (
              <div className="space-y-2">
                {slice.map((product) => (
                  <ProductRow
                    key={product.sku}
                    sku={product.sku}
                    title={product.title}
                    brand={product.brand}
                    category={product.category}
                    subCategory={product.subCategory}
                    images={product.images}
                    stock={product.stock}
                    branch={branch}
                    href={productHref(product.sku, returnTo)}
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {slice.map((product) => (
                  <ProductCard
                    key={product.sku}
                    sku={product.sku}
                    title={product.title}
                    brand={product.brand}
                    category={product.category}
                    subCategory={product.subCategory}
                    images={product.images}
                    stock={product.stock}
                    branch={branch}
                    href={productHref(product.sku, returnTo)}
                  />
                ))}
              </div>
            )}
            <Pagination state={viewState} pages={pages} />
          </main>
        </div>
      )}
    </div>
  );
}

function productHref(sku: string, from: string) {
  return `/product/${encodeURIComponent(sku)}?from=${encodeURIComponent(from)}`;
}

function GridIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="2" y="2" width="5" height="5" rx="0.5" fill="currentColor" />
      <rect x="9" y="2" width="5" height="5" rx="0.5" fill="currentColor" />
      <rect x="2" y="9" width="5" height="5" rx="0.5" fill="currentColor" />
      <rect x="9" y="9" width="5" height="5" rx="0.5" fill="currentColor" />
    </svg>
  );
}

function ListIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 4h10M3 8h10M3 12h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
