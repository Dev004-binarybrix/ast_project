import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CopyButton } from "@/components/copy-button";
import { ProductGallery } from "@/components/product-gallery";
import { RichText } from "@/components/rich-text";
import { StaffHeader } from "@/components/staff-header";
import { getProduct } from "@/lib/catalogue";
import { getCurrentUser, getWorkingBranch } from "@/lib/current";
import { totalStock } from "@/lib/format";
import { locationLabel, stockLocationOrder } from "@/lib/locations";
import type { StockLocation } from "@/lib/types";

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ sku: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "admin") redirect("/admin/users");

  const { sku } = await params;
  const product = await getProduct(sku);
  if (!product) notFound();
  const { from } = await searchParams;
  const back = from && from.startsWith("/results") ? from : "/search";
  const branch = await getWorkingBranch(user.branch);
  const query = queryFrom(back);
  const rows = stockLocationOrder();
  const fitment = product.specs.find((spec) => spec.label === "Fitment")?.value;
  const fits = [product.size, fitment].filter(Boolean).join(", ");
  const available = totalStock(product.stock);

  return (
    <div className="min-h-screen bg-white">
      <StaffHeader user={user} branch={branch} query={query} returnTo={back} />
      <main className="mx-auto max-w-[1120px] px-5 py-4">
        <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-[#616161]">
          <Link href="/search" className="text-[#0f6cbd] hover:underline">Search</Link>
          {query ? (
            <>
              <span aria-hidden="true">/</span>
              <Link href={back} className="text-[#0f6cbd] hover:underline">“{query}”</Link>
            </>
          ) : back.startsWith("/results") ? (
            <>
              <span aria-hidden="true">/</span>
              <Link href={back} className="text-[#0f6cbd] hover:underline">Results</Link>
            </>
          ) : null}
          <span aria-hidden="true">/</span>
          <span className="text-[#242424]">{product.title}</span>
        </nav>

        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <ProductGallery title={product.title} brand={product.brand} category={product.category} images={product.images} />

          <section>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#8a8a8a]">{product.brand}</p>
            <h1 className="mt-1 text-[28px] font-semibold leading-tight text-[#242424]">{product.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-[#424242]">
              <span>SKU / Part number</span>
              <span className="font-semibold text-[#242424]">{product.sku}</span>
              <CopyButton value={product.sku} />
            </div>
            <p className="mt-2 text-sm text-[#616161]">
              Category: {product.category}
              {product.subCategory ? <span className="ml-4">Sub-category: {product.subCategory}</span> : null}
              {fits ? <span className="ml-4">Fits: {fits}</span> : null}
            </p>

            <div className="mt-5 flex items-baseline justify-between gap-3">
              <h2 className="text-sm font-semibold text-[#242424]">Stock by location</h2>
              <p className="text-sm font-medium text-[#0e700e]">Total available: {available}</p>
            </div>
            <table className="mt-2 w-full border-collapse text-sm">
              <thead>
                <tr className="bg-[#f3f3f3] text-left text-xs text-[#616161]">
                  <th className="px-3 py-2 font-medium">Location</th>
                  <th className="px-3 py-2 text-right font-medium">Stock</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((location) => {
                  const qty = product.stock[location as StockLocation] ?? 0;
                  const status = stockStatus(location, qty);
                  return (
                    <tr key={location} className={`border-b border-[#f0f0f0] ${location === branch ? "bg-[#eaf3fb]" : "bg-white"}`}>
                      <td className="px-3 py-2 text-[#242424]">
                        {locationLabel(location)}
                        {location === branch ? " (your branch)" : ""}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-[#242424]">{qty}</td>
                      <td className="px-3 py-2">
                        <span className="inline-flex items-center gap-1.5 text-[#424242]">
                          <span className={`h-2 w-2 rounded-full ${status.dot}`} />
                          {status.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="mt-4 flex flex-wrap gap-2">
              <CopyButton value={product.sku} label="Copy part number" />
              <Link href={back} className="inline-flex h-8 items-center rounded-[4px] border border-[#d1d1d1] bg-white px-3 text-sm text-[#242424] hover:bg-[#f5f5f5]">
                Back to results
              </Link>
            </div>
          </section>
        </div>

        <section className="mt-6 space-y-2">
          <Accordion title="Description" open>
            <RichText text={product.description} />
          </Accordion>
          <Accordion title="Specs" open>
            <dl>
              {product.specs.map((spec) => (
                <div key={spec.label} className="grid grid-cols-[180px_minmax(0,1fr)] gap-4 border-b border-[#f0f0f0] py-2 text-sm">
                  <dt className="text-[#616161]">{spec.label}</dt>
                  <dd className="font-semibold text-[#242424]">
                    {/^https?:\/\//i.test(spec.value) ? (
                      <a href={spec.value} target="_blank" rel="noreferrer" className="break-all text-[#0f6cbd] hover:underline">
                        {spec.value}
                      </a>
                    ) : (
                      spec.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </Accordion>
          <Accordion title="How-to Guide">
            <RichText text={product.howTo} />
          </Accordion>
        </section>
      </main>
    </div>
  );
}

function queryFrom(back: string) {
  const mark = back.indexOf("?");
  if (mark < 0) return "";
  return new URLSearchParams(back.slice(mark + 1)).get("q")?.trim() ?? "";
}

function stockStatus(location: string, qty: number) {
  if (qty <= 0) return { label: "Out of stock", dot: "bg-[#c4314b]" };
  if (location === "Supplier") return { label: "2–3 days", dot: "bg-[#f2c811]" };
  return { label: "In stock", dot: "bg-[#0e700e]" };
}

function Accordion({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group rounded-[4px] border border-[#e6e6e6] bg-white px-4 py-3">
      <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-[#242424] [&::-webkit-details-marker]:hidden">
        {title}
        <span className="text-[#616161] group-open:hidden" aria-hidden="true">▾</span>
        <span className="hidden text-[#616161] group-open:inline" aria-hidden="true">▴</span>
      </summary>
      <div className="pt-3 text-sm leading-6 text-[#424242]">{children}</div>
    </details>
  );
}
