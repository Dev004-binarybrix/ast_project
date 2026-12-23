const IMAGE_EXT = /\.(avif|gif|jpe?g|png|svg|webp)(\?.*)?$/i;

export function parseImageList(value: string) {
  const text = value.trim();
  if (!text) return [] as string[];
  const parts = text.includes("|") ? text.split("|") : text.split(/,(?=\s*(?:https?:\/\/|\/))/);
  return parts.map((item) => normalizeImageRef(item)).filter((item): item is string => Boolean(item));
}

export function normalizeImageRef(value: string) {
  const text = value.trim();
  if (!text) return null;
  const lower = text.toLowerCase();
  if (lower.startsWith("javascript:") || lower.startsWith("data:") || lower.startsWith("vbscript:")) return null;
  if (/^https?:\/\//i.test(text) || text.startsWith("/")) return text;
  if (IMAGE_EXT.test(text) && !text.includes("..") && !text.includes("\\")) return `/products/${text.replace(/^\.?\//, "")}`;
  return null;
}

export function invalidImageRefs(value: string) {
  const text = value.trim();
  if (!text) return [] as string[];
  const parts = text.includes("|") ? text.split("|") : text.split(/,(?=\s*(?:https?:\/\/|\/))/);
  return parts.map((item) => item.trim()).filter((item) => item && !normalizeImageRef(item));
}
