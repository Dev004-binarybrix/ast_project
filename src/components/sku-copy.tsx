import { CopyButton } from "./copy-button";

export function SkuCopy({
  sku,
  compact = false,
}: {
  sku: string;
  compact?: boolean;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span
        className={`rounded-[3px] bg-[#fff3bf] px-1.5 py-0.5 font-mono font-semibold tracking-wide text-[#242424] ${
          compact ? "text-xs" : "text-sm"
        }`}
      >
        {sku}
      </span>
      <CopyButton value={sku} />
    </div>
  );
}
