"use client";

import { setBranchAction } from "@/lib/actions";
import { BRANCHES } from "@/lib/types";

export function BranchPicker({ branch, returnTo }: { branch: string; returnTo: string }) {
  return (
    <form action={setBranchAction} className="relative hidden sm:block">
      <input type="hidden" name="returnTo" value={returnTo} />
      <label className="sr-only" htmlFor="branch">Working branch</label>
      <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[#616161]">
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M8 1.5a4.2 4.2 0 0 0-4.2 4.2c0 3.2 4.2 8.3 4.2 8.3s4.2-5.1 4.2-8.3A4.2 4.2 0 0 0 8 1.5zm0 5.6a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 0 1 0 2.8z" fill="currentColor" />
        </svg>
      </span>
      <select
        id="branch"
        name="branch"
        defaultValue={branch}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        className="h-8 appearance-none rounded-[4px] border-0 bg-transparent pl-7 pr-5 text-sm text-[#242424]"
      >
        {BRANCHES.map((item) => (
          <option key={item} value={item}>{item}</option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-[10px] text-[#616161]" aria-hidden="true">▾</span>
    </form>
  );
}
