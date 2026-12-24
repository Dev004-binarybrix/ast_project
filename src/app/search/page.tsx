import Link from "next/link";
import { redirect } from "next/navigation";
import { CategoryChildrenList, RecentSearchList } from "@/components/preview-more";
import { StaffHeader } from "@/components/staff-header";
import { listCategoryTree, listProducts } from "@/lib/catalogue";
import { subcategoryKey } from "@/lib/category-tree";
import { categoryTone } from "@/lib/constants";
import { getCurrentUser, getWorkingBranch, recentSearches } from "@/lib/current";

export default async function SearchHomePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "admin") redirect("/admin/users");
  const branch = await getWorkingBranch(user.branch);
  const recent = await recentSearches();
  const first = user.name.split(" ")[0];
  const products = await listProducts();
  const categories = (await listCategoryTree()).map((category) => ({
    ...category,
    tone: categoryTone(category.name),
  }));

  return (
    <div className="min-h-screen bg-[#f5f5f5]">
      <StaffHeader user={user} branch={branch} returnTo="/search" />
      <main className="mx-auto max-w-6xl px-4 py-12">
        <p className="text-sm text-[#616161]">{branch}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Welcome back, {first}</h1>
        <p className="mt-2 max-w-xl text-[#424242]">
          Search part numbers, cross-references and names. Stock is shown for your branch first, then the other branches, supplier and the bulk warehouse.
        </p>
        <div className="mt-8">
          <h2 className="text-sm font-semibold">Your recent searches</h2>
          {recent.length === 0 ? (
            <p className="mt-2 text-sm text-[#616161]">Searches you run will be listed here.</p>
          ) : (
            <RecentSearchList
              items={recent.map((query) => ({
                query,
                href: `/results?q=${encodeURIComponent(query)}`,
              }))}
            />
          )}
          {products.length > 0 ? (
            <Link href="/results?browse=1" className="mt-4 inline-block text-sm font-medium text-[#0f6cbd] hover:underline">
              Browse all parts
            </Link>
          ) : null}
        </div>
        {products.length === 0 ? (
          <div className="mt-8 rounded-[4px] border border-dashed border-[#d1d1d1] bg-white px-5 py-8">
            <p className="text-sm font-semibold text-[#242424]">The catalogue is empty</p>
            <p className="mt-1 text-sm text-[#616161]">Ask an administrator to import products. Categories will appear here after the first import.</p>
          </div>
        ) : (
          <div className="mt-8 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {categories.map((category) => (
              <section
                key={category.name}
                className="rounded-[4px] border border-[#ececec] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
              >
                <Link
                  href={`/results?category=${encodeURIComponent(category.name)}`}
                  className="block hover:text-[#0f6cbd]"
                >
                  <span className="block h-2 w-10 rounded-full" style={{ background: category.tone.to }} />
                  <span className="mt-3 block text-sm font-semibold">{category.name}</span>
                  <span className="text-xs text-[#616161]">{category.count} parts</span>
                </Link>
                <CategoryChildrenList
                  category={category.name}
                  items={category.children.map((child) => ({
                    name: child.name,
                    count: child.count,
                    href: `/results?subcategory=${encodeURIComponent(subcategoryKey(category.name, child.name))}`,
                  }))}
                />
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
