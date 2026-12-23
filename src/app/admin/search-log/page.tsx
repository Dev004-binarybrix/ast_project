import Link from "next/link";
import { formatLogWhen, formatWhen } from "@/lib/format";
import { getCurrentUser } from "@/lib/current";
import { listSearchLogs, searchLogRows, searchLogStats } from "@/lib/search-log";

const TONE = {
  missing: "bg-[#f2c811]",
  synonym: "bg-[#0f6cbd]",
  spelling: "bg-[#0f6cbd]",
  category: "bg-[#c4314b]",
} as const;

export default async function SearchLogPage({
  searchParams,
}: {
  searchParams: Promise<{ term?: string }>;
}) {
  await getCurrentUser();
  const { term } = await searchParams;
  const logs = await listSearchLogs();
  const rows = await searchLogRows(logs);
  const stats = await searchLogStats(logs);
  const selected = rows.find((row) => row.query.toLowerCase() === (term ?? "").toLowerCase()) ?? null;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight text-[#242424]">Search log</h1>
          <p className="mt-1 text-sm text-[#616161]">Searches that returned no results, reviewed by AI against the catalogue.</p>
        </div>
        <a href="/admin/search-log/export" className="inline-flex h-8 items-center rounded-[4px] border border-[#d1d1d1] bg-white px-3 text-sm font-medium text-[#242424] hover:bg-[#fafafa]">
          Export CSV
        </a>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="No-result searches (7 days)" value={stats.recent} hint={stats.change} />
        <Stat label="Unique terms" value={stats.unique} hint={stats.branches === 1 ? "Across 1 branch" : `Across ${stats.branches} branches`} />
        <Stat label="Likely spelling issues" value={stats.spelling} hint="AI can add synonyms" />
        <Stat label="Likely missing products" value={stats.missing} hint="Worth sourcing" />
      </div>

      <p className="flex items-start gap-2 rounded-[4px] bg-[#eff6fc] px-4 py-3 text-sm text-[#242424]">
        <span className="mt-0.5 text-[#0f6cbd]" aria-hidden="true">✦</span>
        <span><span className="font-semibold">AI insight:</span> {stats.insight}</span>
      </p>

      <div className="overflow-hidden rounded-[4px] border border-[#e1e1e1] bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="text-xs text-[#424242]">
            <tr className="border-b border-[#e1e1e1] bg-[#ebebeb]">
              <th className="bg-[#ebebeb] px-5 py-3 font-medium">Search term</th>
              <th className="bg-[#ebebeb] px-3 py-3 font-medium">Times</th>
              <th className="bg-[#ebebeb] px-3 py-3 font-medium">Last searched</th>
              <th className="bg-[#ebebeb] px-3 py-3 font-medium">Branch</th>
              <th className="bg-[#ebebeb] px-3 py-3 font-medium">AI suggestion</th>
              <th className="bg-[#ebebeb] px-5 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.query} className="border-b border-[#f5f5f5] last:border-0">
                <td className="px-5 py-3 font-medium text-[#242424]">{row.query}</td>
                <td className="px-3 py-3">{row.times}</td>
                <td className="px-3 py-3 text-[#424242]">{formatLogWhen(row.lastSearched)}</td>
                <td className="px-3 py-3">{row.branch}</td>
                <td className="whitespace-nowrap px-3 py-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3f3f3] px-2 py-0.5 text-xs font-medium text-[#242424]">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${TONE[row.tone]}`} />
                    {row.suggestion}
                  </span>
                </td>
                <td className="px-5 py-3">
                  <Link href={`/admin/search-log?term=${encodeURIComponent(row.query)}`} className="font-medium text-[#0f6cbd] hover:underline">
                    Review
                  </Link>
                </td>
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-[#616161]">No empty searches yet.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {selected ? (
        <section className="rounded-[4px] border border-[#e1e1e1] bg-white px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">Review “{selected.query}”</h2>
              <p className="mt-1 text-sm text-[#616161]">
                {selected.suggestion}. Searched {selected.times} {selected.times === 1 ? "time" : "times"}, most recently from {selected.branch}.
              </p>
            </div>
            <Link href="/admin/search-log" className="text-sm font-medium text-[#0f6cbd] hover:underline">Close</Link>
          </div>
          <ul className="mt-3 divide-y divide-[#f5f5f5] text-sm">
            {selected.searches.map((search) => (
              <li key={`${search.userName}-${search.createdAt}`} className="flex flex-wrap justify-between gap-2 py-2">
                <span>{search.userName}</span>
                <span className="text-[#616161]">{search.branch} · {formatWhen(search.createdAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </section>
  );
}

function Stat({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <article className="rounded-[4px] border border-[#e1e1e1] bg-white px-4 py-3">
      <p className="text-xs text-[#616161]">{label}</p>
      <p className="mt-2 text-[28px] font-semibold leading-none text-[#242424]">{value}</p>
      <p className="mt-2 text-xs text-[#616161]">{hint}</p>
    </article>
  );
}
