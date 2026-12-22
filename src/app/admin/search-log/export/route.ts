import { getCurrentUser } from "@/lib/current";
import { listSearchLogs, searchLogRows } from "@/lib/search-log";
import { readyUsers } from "@/lib/users";

function cell(value: string | number) {
  const text = String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

export async function GET() {
  await readyUsers();
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return new Response("Sign in as an administrator to export the search log.", { status: 401 });
  }
  const rows = searchLogRows(listSearchLogs());
  const lines = [
    ["Search term", "Times", "Last searched", "Branch", "AI suggestion"].map(cell).join(","),
    ...rows.map((row) => [row.query, row.times, row.lastSearched, row.branch, row.suggestion].map(cell).join(",")),
  ];
  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="search-log.csv"',
    },
  });
}
