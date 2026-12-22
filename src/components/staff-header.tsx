import { logoutAction } from "@/lib/actions";
import type { PublicUser } from "@/lib/types";
import { BranchPicker } from "./branch-picker";
import { Logo } from "./logo";

export function StaffHeader({
  user,
  branch,
  query = "",
  returnTo = "/search",
}: {
  user: PublicUser;
  branch: string;
  query?: string;
  returnTo?: string;
}) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-[#e1e1e1] bg-white px-4">
      <Logo href="/search" />
      <form action="/results" method="get" className="mx-auto flex w-full min-w-0 max-w-[560px] flex-1">
        <label className="sr-only" htmlFor="header-search">Search</label>
        <span className="relative min-w-0 flex-1">
          <svg className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#616161]" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="7" cy="7" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <path d="M10.2 10.2L13.5 13.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <input
            id="header-search"
            name="q"
            defaultValue={query}
            placeholder="Search parts, part numbers or brands"
            className="h-8 w-full rounded-l-[4px] border border-r-0 border-[#d1d1d1] py-0 pl-8 pr-3 text-sm outline-none focus:border-[#0f6cbd]"
          />
        </span>
        <button type="submit" className="h-8 rounded-r-[4px] bg-[#0f6cbd] px-4 text-sm font-semibold text-white hover:bg-[#115ea3]">
          Search
        </button>
      </form>
      <BranchPicker branch={branch} returnTo={returnTo} />
      <div className="flex shrink-0 items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-[#f0f0f0] text-[#616161]" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 16 16">
            <circle cx="8" cy="5.5" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.3" />
            <path d="M3.2 13c.6-2.4 2.4-3.6 4.8-3.6s4.2 1.2 4.8 3.6" fill="none" stroke="currentColor" strokeWidth="1.3" />
          </svg>
        </span>
        <span className="hidden text-sm font-medium text-[#242424] lg:inline">{user.name}</span>
        <form action={logoutAction}>
          <button type="submit" className="whitespace-nowrap text-sm text-[#0f6cbd] hover:underline">Sign out</button>
        </form>
      </div>
    </header>
  );
}
