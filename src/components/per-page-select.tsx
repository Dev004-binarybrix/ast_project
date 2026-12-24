"use client";

import { useRouter } from "next/navigation";

export function PerPageSelect({
  value,
  options,
}: {
  value: number;
  options: { value: number; href: string }[];
}) {
  const router = useRouter();
  return (
    <label className="flex items-center gap-2 text-sm text-[#616161]">
      <span>Per page</span>
      <select
        value={value}
        aria-label="Results per page"
        className="h-8 rounded-[4px] border border-[#d1d1d1] bg-white px-2 text-sm text-[#242424]"
        onChange={(event) => {
          const href = options.find((option) => option.value === Number(event.target.value))?.href;
          if (href) router.push(href);
        }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.value}
          </option>
        ))}
      </select>
    </label>
  );
}
