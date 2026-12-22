import Link from "next/link";

export function Logo({ href, admin = false }: { href: string; admin?: boolean }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 shrink-0 rounded-[4px]">
      <span className="grid h-8 w-8 place-items-center rounded-[4px] bg-[#e85d04] text-[11px] font-bold leading-none tracking-tight text-white">
        A-Z
      </span>
      <span className="text-[18px] font-semibold tracking-tight text-[#242424]">AST</span>
      {admin ? (
        <span className="rounded-full bg-[#f0f0f0] px-2 py-0.5 text-xs font-medium text-[#5c5c5c]">Admin</span>
      ) : null}
    </Link>
  );
}
