import Link from "next/link";
import { redirect } from "next/navigation";
import { StaffHeader } from "@/components/staff-header";
import { listProducts } from "@/lib/catalogue";
import { CATEGORY_TONES } from "@/lib/constants";
import { getCurrentUser, getWorkingBranch, recentSearches } from "@/lib/current";

export default async function SearchHomePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "admin") redirect("/admin/users");
  const branch = await getWorkingBranch(user.branch);
  const recent = await recentSearches();
  const first = user.name.split(" ")[0];
  const products = listProducts();
  const categories = Object.keys(CATEGORY_TONES).map((name) => ({
    name,
    count: products.filter((product) => product.category === name).length,
    tone: CATEGORY_TONES[name],
  }));

  return (
    <div className="min-h-screen bg-[#f5f5f5]">
      <StaffHeader user={user} branch={branch} returnTo="/search" />
      <main className="mx-auto max-w-5xl px-4 py-12">
        <p className="text-sm text-[#616161]">{branch}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Welcome back, {first}</h1>
        <p className="mt-2 max-w-xl text-[#424242]">
          Search part numbers, cross-references and names. Stock is shown for your branch first, then the other branches, supplier and the bulk warehouse.
        </p>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <Link
              key={category.name}
              href={`/results?category=${encodeURIComponent(category.name)}`}
              className="rounded-[4px] border border-[#ececec] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:border-[#c7c7c7]"
            >
              <span className="block h-2 w-10 rounded-full" style={{ background: category.tone.to }} />
              <span className="mt-3 block text-sm font-semibold">{category.name}</span>
              <span className="text-xs text-[#616161]">{category.count} parts</span>
            </Link>
          ))}
        </div>
        <div className="mt-8">
          <h2 className="text-sm font-semibold">Your recent searches</h2>
          {recent.length === 0 ? (
            <p className="mt-2 text-sm text-[#616161]">Searches you run will be listed here.</p>
          ) : (
            <ul className="mt-3 flex flex-wrap gap-2">
              {recent.map((query) => (
                <li key={query}>
                  <Link href={`/results?q=${encodeURIComponent(query)}`} className="inline-flex rounded-full border border-[#e1e1e1] bg-white px-3 py-1 text-sm hover:border-[#0f6cbd]">
                    {query}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link href="/results?browse=1" className="mt-4 inline-block text-sm font-medium text-[#0f6cbd] hover:underline">
            Browse all parts
          </Link>
        </div>
      </main>
    </div>
  );
}
