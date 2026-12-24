"use client";

import { useRouter } from "next/navigation";
import { savePerPageAction } from "@/lib/actions";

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
        className="select-compact h-8 rounded-[4px] border border-[#d1d1d1] bg-white text-sm text-[#242424]"
        onChange={(event) => {
          const next = Number(event.target.value);
          const href = options.find((option) => option.value === next)?.href;
          if (!href) return;
          void savePerPageAction(next).then(() => {
            router.push(href);
            router.refresh();
          });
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
