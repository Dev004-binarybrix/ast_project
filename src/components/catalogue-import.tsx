"use client";

import { useActionState } from "react";
import { importCatalogueAction, type ImportActionState } from "@/lib/actions";

export function CatalogueImport({ productCount }: { productCount: number }) {
  const [state, action, pending] = useActionState(importCatalogueAction, null as ImportActionState);

  return (
    <section className="rounded-[4px] border border-[#e1e1e1] bg-white px-5 py-4">
      <h2 className="text-base font-semibold text-[#242424]">Import products</h2>
      <p className="mt-1 text-sm text-[#616161]">
        Upload the Excel workbook, or a CSV with the same Products columns. The catalogue currently holds {productCount} products.
      </p>
      <form action={action} className="mt-4 space-y-4">
        <label className="block text-sm font-medium text-[#242424]">
          Excel or CSV file
          <input
            type="file"
            name="file"
            accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
            required
            className="mt-1.5 block w-full text-sm text-[#424242] file:mr-3 file:h-8 file:rounded-[4px] file:border file:border-[#d1d1d1] file:bg-white file:px-3 file:text-sm file:font-medium file:text-[#242424]"
          />
        </label>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-[#242424]">Import mode</legend>
          <label className="flex items-start gap-2 text-sm text-[#424242]">
            <input type="radio" name="mode" value="merge" defaultChecked className="mt-1" />
            <span>
              <span className="font-medium text-[#242424]">Update and add</span>
              <span className="block text-[#616161]">Matching SKUs are updated. New SKUs are added. Other products stay in the catalogue.</span>
            </span>
          </label>
          <label className="flex items-start gap-2 text-sm text-[#424242]">
            <input type="radio" name="mode" value="replace" className="mt-1" />
            <span>
              <span className="font-medium text-[#242424]">Replace entire catalogue</span>
              <span className="block text-[#616161]">The file becomes the full product list. Products missing from the file are removed.</span>
            </span>
          </label>
        </fieldset>
        <button
          type="submit"
          disabled={pending}
          className="h-8 rounded-[4px] bg-[#0f6cbd] px-3 text-sm font-semibold text-white hover:bg-[#115ea3] disabled:opacity-60"
        >
          {pending ? "Importing…" : "Import file"}
        </button>
      </form>
      {state?.error ? (
        <div className="mt-4 rounded-[4px] bg-[#fdf3f4] px-3 py-2 text-sm text-[#8b1e33]" role="alert">
          <p>{state.error}</p>
          {state.issues?.length ? (
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {state.issues.map((issue) => (
                <li key={`${issue.row}-${issue.message}`}>
                  Row {issue.row}: {issue.message}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
      {state?.ok ? (
        <p className="mt-4 rounded-[4px] bg-[#f1faf1] px-3 py-2 text-sm text-[#0e700e]" role="status">
          {state.replaced
            ? `Catalogue replaced. ${state.total} products imported.`
            : `Import complete. ${state.added} added, ${state.updated} updated. Catalogue now holds ${state.total} products.`}
        </p>
      ) : null}
    </section>
  );
}
