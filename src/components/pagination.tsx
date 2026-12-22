import Link from "next/link";
import { hrefFor, type SearchState } from "@/lib/query";

export function Pagination({ state, pages }: { state: SearchState; pages: number }) {
  if (pages <= 1) return null;
  const current = Math.min(state.page, pages);
  const items = pageList(current, pages);
  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-1 py-6">
      <PageLink href={current > 1 ? hrefFor(state, { page: current - 1 }) : undefined} label="Previous page">‹</PageLink>
      {items.map((item, index) =>
        item === "…" ? (
          <span key={`gap-${index}`} className="px-1 text-sm text-[#616161]">…</span>
        ) : (
          <PageLink key={item} href={item === current ? undefined : hrefFor(state, { page: item })} current={item === current} label={`Page ${item}`}>
            {item}
          </PageLink>
        ),
      )}
      <PageLink href={current < pages ? hrefFor(state, { page: current + 1 }) : undefined} label="Next page">›</PageLink>
    </nav>
  );
}

function PageLink({ href, children, current, label }: { href?: string; children: React.ReactNode; current?: boolean; label: string }) {
  const className = `grid h-8 min-w-8 place-items-center rounded-[4px] px-2 text-sm ${current ? "font-semibold text-[#0f6cbd]" : "text-[#242424] hover:bg-[#f0f0f0]"} ${href ? "" : "pointer-events-none opacity-40"}`;
  if (!href) return <span className={current ? className.replace("opacity-40", "") : className} aria-current={current ? "page" : undefined}>{children}</span>;
  return <Link href={href} aria-label={label} aria-current={current ? "page" : undefined} className={className}>{children}</Link>;
}

function pageList(current: number, pages: number) {
  const wanted = new Set([1, pages, current - 1, current, current + 1]);
  const sorted = [...wanted].filter((page) => page >= 1 && page <= pages).sort((a, b) => a - b);
  const list: Array<number | "…"> = [];
  for (const page of sorted) {
    const previous = list[list.length - 1];
    if (typeof previous === "number" && page - previous > 1) list.push("…");
    list.push(page);
  }
  return list;
}
