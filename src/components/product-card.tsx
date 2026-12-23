import Link from "next/link";
import type { StockLocation } from "@/lib/types";
import { CopyButton } from "./copy-button";
import { ProductMedia } from "./product-visual";
import { StockFlyout } from "./stock-flyout";

export function ProductCard({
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
    <article className="relative flex flex-col overflow-visible rounded-[4px] border border-[#ececec] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <ProductMedia title={title} brand={brand} category={category} images={images} href={href} />
      <div className="flex flex-1 flex-col gap-1.5 px-3 py-2.5">
        <Link href={href} className="line-clamp-2 text-sm font-semibold leading-5 text-[#242424] hover:text-[#0f6cbd]">
          {title}
        </Link>
        <p className="text-xs text-[#616161]">{[category, subCategory].filter(Boolean).join(" · ")}</p>
        <div className="flex items-center gap-1">
          <span className="font-mono text-xs text-[#616161]">{sku}</span>
          <CopyButton value={sku} iconOnly />
        </div>
        <StockFlyout stock={stock} branch={branch} variant="card" />
      </div>
    </article>
  );
}
