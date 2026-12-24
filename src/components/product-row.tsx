import Link from "next/link";
import type { StockLocation } from "@/lib/types";
import { ProductMedia } from "./product-visual";
import { SkuCopy } from "./sku-copy";
import { StockFlyout } from "./stock-flyout";

export function ProductRow({
  sku,
  title,
  brand,
  category,
  subCategory,
  images,
  stock,
  branch,
  href,
}: {
  sku: string;
  title: string;
  brand: string;
  category: string;
  subCategory?: string;
  images?: string[];
  stock: Record<StockLocation, number>;
  branch: string;
  href: string;
}) {
  return (
    <article className="flex items-center gap-4 rounded-[4px] border border-[#ececec] bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <ProductMedia title={title} brand={brand} category={category} images={images} size="row" href={href} />
      <div className="min-w-0 flex-1">
        <Link href={href} className="block truncate text-sm font-semibold hover:text-[#0f6cbd]">{title}</Link>
        <p className="text-xs text-[#616161]">{[brand, category, subCategory].filter(Boolean).join(" · ")}</p>
        <div className="mt-1">
          <SkuCopy sku={sku} compact />
        </div>
      </div>
      <StockFlyout stock={stock} branch={branch} align="right" />
    </article>
  );
}
