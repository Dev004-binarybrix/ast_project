"use client";

import Link from "next/link";
import { useState } from "react";

const CATEGORY_PREVIEW = 5;
const RECENT_PREVIEW = 10;

function MoreToggle({
  total,
  preview,
  expanded,
  onToggle,
}: {
  total: number;
  preview: number;
  expanded: boolean;
  onToggle: () => void;
}) {
  if (total <= preview) return null;
  return (
    <button type="button" onClick={onToggle} className="mt-2 text-xs font-medium text-[#0f6cbd] hover:underline">
      {expanded ? "Hide More" : "View more"}
    </button>
  );
}

export function CategoryChildrenList({
  category,
  items,
}: {
  category: string;
  items: Array<{ name: string; count: number; href: string }>;
}) {
  const [expanded, setExpanded] = useState(false);
  if (items.length === 0) return null;
  const shown = expanded ? items : items.slice(0, CATEGORY_PREVIEW);
  return (
    <div className="mt-3 border-l border-[#ececec] pl-3">
      <ul className="space-y-1" aria-label={`${category} sub-categories`}>
        {shown.map((child) => (
          <li key={child.name}>
            <Link
              href={child.href}
              className="flex items-center justify-between gap-3 text-sm text-[#424242] hover:text-[#0f6cbd]"
            >
              <span className="min-w-0 truncate">{child.name}</span>
              <span className="shrink-0 text-xs text-[#8a8a8a]">{child.count}</span>
            </Link>
          </li>
        ))}
      </ul>
      <MoreToggle total={items.length} preview={CATEGORY_PREVIEW} expanded={expanded} onToggle={() => setExpanded((value) => !value)} />
    </div>
  );
}

export function RecentSearchList({ items }: { items: Array<{ query: string; href: string }> }) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? items : items.slice(0, RECENT_PREVIEW);
  return (
    <div>
      <ul className="mt-3 flex flex-wrap gap-2">
        {shown.map((item) => (
          <li key={item.query}>
            <Link href={item.href} className="inline-flex rounded-full border border-[#e1e1e1] bg-white px-3 py-1 text-sm hover:border-[#0f6cbd]">
              {item.query}
            </Link>
          </li>
        ))}
      </ul>
      <MoreToggle total={items.length} preview={RECENT_PREVIEW} expanded={expanded} onToggle={() => setExpanded((value) => !value)} />
    </div>
  );
}
