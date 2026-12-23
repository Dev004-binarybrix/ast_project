"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/lib/actions";
import type { PublicUser } from "@/lib/types";
import { Logo } from "./logo";

const NAV = [
  { href: "/admin/users", label: "Users", icon: "users" },
  { href: "/admin/catalogue", label: "Catalogue", icon: "catalogue" },
  { href: "/admin/search-log", label: "Search log", icon: "log" },
] as const;

export function AdminShell({ user, children }: { user: PublicUser; children: React.ReactNode }) {
  const path = usePathname();
  return (
    <div className="flex min-h-screen flex-col bg-[#f5f5f5]">
      <header className="flex h-14 items-center justify-between border-b border-[#e1e1e1] bg-white px-5">
        <Logo href="/admin/users" admin />
        <div className="flex items-center gap-3">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-[#f0f0f0] text-[#616161]" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 16 16">
              <circle cx="8" cy="5.5" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.3" />
              <path d="M3.2 13c.6-2.4 2.4-3.6 4.8-3.6s4.2 1.2 4.8 3.6" fill="none" stroke="currentColor" strokeWidth="1.3" />
            </svg>
          </span>
          <span className="text-sm font-medium text-[#242424]">{user.role === "admin" ? "Admin" : user.name}</span>
          <form action={logoutAction}>
            <button type="submit" className="text-sm text-[#0f6cbd] hover:underline">Sign out</button>
          </form>
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <aside className="flex w-56 shrink-0 flex-col border-r border-[#e1e1e1] bg-white px-3 py-4">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wide text-[#8a8a8a]">Admin</p>
          <nav className="space-y-1">
            {NAV.map((item) => {
              const active = path.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex items-center gap-2 rounded-[4px] px-3 py-2 text-sm ${active ? "bg-[#f5f5f5] font-semibold text-[#242424]" : "text-[#424242] hover:bg-[#fafafa]"}`}
                >
                  {active ? <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-[#0f6cbd]" /> : null}
                  <NavIcon name={item.icon} />
                  {item.label}
                </Link>
              );
            })}
            <div className="flex items-center justify-between rounded-[4px] px-3 py-2 text-sm text-[#a0a0a0]">
              <span className="flex items-center gap-2">
                <NavIcon name="promo" />
                Promotions
              </span>
              <span className="rounded-full bg-[#f0f0f0] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide">Later</span>
            </div>
          </nav>
        </aside>
        <main className="min-w-0 flex-1 px-6 py-6">{children}</main>
      </div>
    </div>
  );
}

function NavIcon({ name }: { name: string }) {
  const common = { width: 16, height: 16, viewBox: "0 0 16 16", "aria-hidden": true as const };
  if (name === "log") {
    return (
      <svg {...common}>
        <rect x="2" y="2" width="12" height="12" rx="2" fill="none" stroke="currentColor" strokeWidth="1.3" />
        <path d="M5 6h6M5 8.5h6M5 11h3" stroke="currentColor" strokeWidth="1.3" />
      </svg>
    );
  }
  if (name === "catalogue") {
    return (
      <svg {...common}>
        <rect x="2.5" y="3" width="11" height="10" rx="1.4" fill="none" stroke="currentColor" strokeWidth="1.3" />
        <path d="M5 6h6M5 8.5h6M5 11h4" stroke="currentColor" strokeWidth="1.3" />
      </svg>
    );
  }
  if (name === "promo") {
    return (
      <svg {...common}>
        <path d="M3 8.5L8 3h5v5l-5.5 5.5L3 8.5z" fill="none" stroke="currentColor" strokeWidth="1.3" />
        <circle cx="11" cy="5" r="0.8" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <circle cx="6" cy="5" r="2" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="11" cy="5.5" r="1.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M2.5 12.5c.4-2 2-3 3.5-3s3.1 1 3.5 3M10 9.6c.8-.2 1.6-.1 2.4.4.6.8.8 1.6.8 2.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}
