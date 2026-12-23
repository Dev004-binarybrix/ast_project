import { CatalogueImport } from "@/components/catalogue-import";
import { listProducts } from "@/lib/catalogue";
import { IMPORT_COLUMNS } from "@/lib/product-import";
import { readyUsers } from "@/lib/users";

export default async function CataloguePage() {
  await readyUsers();
  const products = listProducts();
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight text-[#242424]">Catalogue</h1>
          <p className="mt-1 text-sm text-[#616161]">
            Download the product import template, fill one row per product, then import the CSV. {products.length} products are in the current catalogue.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/admin/catalogue/export" className="inline-flex h-8 items-center rounded-[4px] border border-[#d1d1d1] bg-white px-3 text-sm font-medium text-[#242424] hover:bg-[#fafafa]">
            Export current catalogue
          </a>
          <a href="/admin/catalogue/template" className="inline-flex h-8 items-center rounded-[4px] border border-[#d1d1d1] bg-white px-3 text-sm font-medium text-[#242424] hover:bg-[#fafafa]">
            Download import template
          </a>
        </div>
      </div>

      <CatalogueImport productCount={products.length} />

      <div className="rounded-[4px] border border-[#e1e1e1] bg-white px-5 py-4">
        <h2 className="text-base font-semibold text-[#242424]">How to fill the file</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#424242]">
          <li>Use a CSV file. Excel can open and save this format.</li>
          <li>Keep the header row exactly as downloaded. Do not rename or reorder columns.</li>
          <li>Put one product on each row. SKU must be unique.</li>
          <li>Required columns are sku, title, brand and category.</li>
          <li>Separate several OE numbers with a comma, for example 1EL010123-001, HL700.</li>
          <li>Write extra specs as Label:Value pairs separated by a pipe, for example Material:Rubber | Finish:Textured black.</li>
          <li>Put image URLs or file paths in the images column. Separate several images with a pipe, for example /products/SW-MAT-BLK-1.jpg | https://example.com/sw-mat-blk-2.jpg.</li>
          <li>Stock columns take whole numbers. Leave a stock cell blank to store 0.</li>
          <li>The template includes three example products. Replace those rows with the real catalogue before import.</li>
        </ul>
      </div>

      <div className="overflow-hidden rounded-[4px] border border-[#e1e1e1] bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="text-xs text-[#424242]">
            <tr className="border-b border-[#e1e1e1] bg-[#ebebeb]">
              <th className="bg-[#ebebeb] px-5 py-3 font-medium">Column</th>
              <th className="bg-[#ebebeb] px-3 py-3 font-medium">Required</th>
              <th className="bg-[#ebebeb] px-3 py-3 font-medium">Example</th>
              <th className="bg-[#ebebeb] px-5 py-3 font-medium">What to enter</th>
            </tr>
          </thead>
          <tbody>
            {IMPORT_COLUMNS.map((column) => (
              <tr key={column.key} className="border-b border-[#f5f5f5] last:border-0">
                <td className="px-5 py-3 font-medium text-[#242424]">{column.label}</td>
                <td className="px-3 py-3">{column.required ? "Yes" : "No"}</td>
                <td className="px-3 py-3 text-[#424242]">{column.example}</td>
                <td className="px-5 py-3 text-[#424242]">{column.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
