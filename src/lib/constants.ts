export const DEMO_PASSWORD = "Password1";
export const PAGE_SIZE = 12;
export const PAGE_SIZE_OPTIONS = [12, 24, 48, 96] as const;

export const CATEGORY_TONES: Record<string, { from: string; to: string; ink: string }> = {
  "Body Parts": { from: "#d6e8f8", to: "#8eb6dc", ink: "#0f3b66" },
  Interior: { from: "#dcefd4", to: "#8fbf86", ink: "#1d4a24" },
  Exterior: { from: "#fde4d2", to: "#f0b27a", ink: "#6b3a12" },
  Lighting: { from: "#e7dff8", to: "#b7a4e4", ink: "#3d2a6b" },
  Fluids: { from: "#f8efc4", to: "#e3c35a", ink: "#5c4810" },
  Electrical: { from: "#f8d8d8", to: "#e39a9a", ink: "#6b2424" },
};

const FALLBACK_TONES = [
  { from: "#d6e8f8", to: "#8eb6dc", ink: "#0f3b66" },
  { from: "#dcefd4", to: "#8fbf86", ink: "#1d4a24" },
  { from: "#fde4d2", to: "#f0b27a", ink: "#6b3a12" },
  { from: "#e7dff8", to: "#b7a4e4", ink: "#3d2a6b" },
  { from: "#f8efc4", to: "#e3c35a", ink: "#5c4810" },
  { from: "#f8d8d8", to: "#e39a9a", ink: "#6b2424" },
];

export function categoryTone(name: string) {
  if (CATEGORY_TONES[name]) return CATEGORY_TONES[name];
  let hash = 0;
  for (const char of name) hash = (hash + char.charCodeAt(0)) % FALLBACK_TONES.length;
  return FALLBACK_TONES[hash];
}
