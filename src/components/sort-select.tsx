"use client";

import { useRouter } from "next/navigation";

export function SortSelect({ value, options }: { value: string; options: { value: string; label: string; href: string }[] }) {
  const router = useRouter();
  return (
    <label className="flex items-center gap-2 text-sm text-[#616161]">
      <span className="sr-only">Sort by</span>
      <select
        value={value}
        aria-label="Sort results"
        className="select-compact h-8 rounded-[4px] border border-[#d1d1d1] bg-white text-sm text-[#242424]"
        onChange={(event) => {
          const href = options.find((option) => option.value === event.target.value)?.href;
          if (href) router.push(href);
        }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </label>
  );
}
