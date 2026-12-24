import { catalogueTokens, listProducts } from "./catalogue";
import { buildCategoryTree, matchesCategoryTree, type CategoryFacet } from "./category-tree";
import { availabilityOrder } from "./locations";
import type { Product, StockLocation } from "./types";

export type Filters = {
  brand: string[];
  category: string[];
  availability: string[];
  color: string[];
  size: string[];
  subcategory: string[];
};

export type Facet = { value: string; count: number };
export type { CategoryFacet };

export type SearchHit = Product & { score: number };

const SYNONYMS: Record<string, string[]> = {
  headlight: ["headlamp", "lamp", "beam"],
  headlamp: ["headlight", "lamp"],
  headlght: ["headlight", "headlamp"],
  bulb: ["lamp", "halogen", "led"],
  wiper: ["blade", "windscreen"],
  windscreen: ["wiper"],
  mat: ["carpet", "floor"],
  mats: ["mat", "carpet"],
  oil: ["lubricant", "helix"],
  helix: ["oil"],
  brake: ["pad", "sensor"],
  mirror: ["glass"],
  bumper: ["corner"],
  indicator: ["flasher", "lamp"],
  fog: ["foglamp", "lamp"],
  foglamp: ["fog"],
  alternator: ["alternater"],
  starter: ["motor"],
  coolant: ["antifreeze"],
  antifreeze: ["coolant"],
  screenwash: ["washer", "wash"],
  seat: ["cover"],
  roof: ["bar", "rack"],
  tow: ["towball", "towbar"],
  towbar: ["towball"],
};

function compact(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function words(value: string) {
  return value.toLowerCase().split(/[^a-z0-9]+/).filter((token) => token.length > 1);
}

function levenshtein(a: string, b: string) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    let previous = i - 1;
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const current = row[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + cost);
      previous = current;
    }
  }
  return row[b.length];
}

function expand(token: string) {
  return [token, ...(SYNONYMS[token] ?? [])];
}

function fuzzyLimit(token: string) {
  if (token.length >= 8) return 2;
  if (token.length >= 5) return 1;
  return 0;
}

function productFields(product: Product) {
  return [
    product.title,
    product.brand,
    product.category,
    product.subCategory,
    product.color,
    product.size,
    product.description,
    product.howTo,
    product.sku,
    ...product.oeNumbers,
    ...product.specs.flatMap((spec) => [spec.label, spec.value]),
  ];
}

function tokenForms(token: string) {
  const forms = new Set([token]);
  if (token.endsWith("s") && token.length > 3) forms.add(token.slice(0, -1));
  else forms.add(`${token}s`);
  return forms;
}

function tokenInText(text: string, token: string) {
  const haystack = new Set(words(text));
  for (const form of tokenForms(token)) {
    if (haystack.has(form)) return true;
  }
  return false;
}

function tokenInProduct(product: Product, token: string) {
  if (productFields(product).some((field) => tokenInText(field, token))) return true;
  const compactToken = compact(token);
  if (!compactToken) return false;
  return [product.sku, ...product.oeNumbers].some((part) => compact(part).includes(compactToken));
}

function phraseInText(text: string, tokens: string[]) {
  if (!tokens.length) return false;
  const haystack = words(text);
  if (haystack.length < tokens.length) return false;
  for (let index = 0; index <= haystack.length - tokens.length; index += 1) {
    const matched = tokens.every((token, offset) => tokenForms(token).has(haystack[index + offset]));
    if (matched) return true;
  }
  return false;
}

function allTokensInText(text: string, tokens: string[]) {
  return tokens.length > 0 && tokens.every((token) => tokenInText(text, token));
}

function skuQueryMatch(product: Product, query: string) {
  const queryCompact = compact(query);
  if (queryCompact.length < 2) return false;
  return [product.sku, ...product.oeNumbers].some((part) => compact(part).includes(queryCompact));
}

function matchRank(product: Product, query: string) {
  const tokens = words(query);
  if (!tokens.length) return 0;
  if (skuQueryMatch(product, query)) return 3;
  const fields = productFields(product);
  if (fields.some((field) => phraseInText(field, tokens))) return 3;
  if (tokens.length === 1 && tokenInProduct(product, tokens[0])) return 3;
  if (fields.some((field) => allTokensInText(field, tokens))) return 2;
  if (tokens.every((token) => tokenInProduct(product, token))) return 1;
  return 0;
}

function splitCompound(token: string, dictionary: string[]) {
  if (token.length < 6 || dictionary.includes(token)) return null;
  const known = new Set(dictionary);
  for (let index = 3; index <= token.length - 3; index += 1) {
    const left = token.slice(0, index);
    const right = token.slice(index);
    if (known.has(left) && known.has(right)) return [left, right];
  }
  return null;
}

function tokenRelaxedInProduct(product: Product, token: string, haystack: string[]) {
  if (tokenInProduct(product, token)) return true;
  const wordsInProduct = new Set(haystack);
  for (const form of expand(token).slice(1)) {
    if (wordsInProduct.has(form) || product.brand.toLowerCase() === form) return true;
  }
  const limit = fuzzyLimit(token);
  if (limit <= 0) return false;
  return haystack.some((word) => word !== token && Math.abs(word.length - token.length) <= limit && levenshtein(word, token) <= limit);
}

type Score = { exact: number; relaxed: number };

function scoreProduct(product: Product, query: string): Score {
  const queryTokens = words(query);
  const queryCompact = compact(query);
  const titleTokens = words(product.title);
  const haystack = words(productFields(product).join(" "));
  const partNumbers = [product.sku, ...product.oeNumbers].map(compact);
  const skuHit = queryCompact.length >= 2 && partNumbers.some((part) => part.includes(queryCompact));
  let exact = 0;
  let relaxed = 0;

  if (skuHit) {
    exact += queryCompact.length >= 4 ? 140 : 80;
  }

  for (const token of queryTokens) {
    const forms = expand(token);
    if (compact(product.sku).includes(token) || product.oeNumbers.some((oe) => compact(oe).includes(token))) {
      exact += 50;
    }
    if (product.brand.toLowerCase() === token) exact += 40;
    if (titleTokens.includes(token)) exact += 34;
    else if (haystack.includes(token) || tokenInProduct(product, token)) exact += 16;
    if (product.category.toLowerCase().includes(token) || product.subCategory.toLowerCase().includes(token)) exact += 18;

    for (const form of forms.slice(1)) {
      if (titleTokens.includes(form) || haystack.includes(form) || product.brand.toLowerCase() === form) {
        relaxed += 22;
      }
    }

    const limit = fuzzyLimit(token);
    if (limit > 0) {
      const near = haystack.some((word) => word !== token && Math.abs(word.length - token.length) <= limit && levenshtein(word, token) <= limit);
      if (near) relaxed += 14;
    }
  }

  const rank = matchRank(product, query);
  const allExact = skuHit || (queryTokens.length > 0 && queryTokens.every((token) => tokenInProduct(product, token)));
  const allRelaxed = allExact || (queryTokens.length > 0 && queryTokens.every((token) => tokenRelaxedInProduct(product, token, haystack)));
  if (!allExact || rank <= 0) exact = 0;
  else exact = rank * 1000 + exact;
  relaxed += exact;
  if (!allRelaxed) relaxed = 0;
  else if (rank > 0) relaxed = rank * 1000 + relaxed;
  return { exact, relaxed };
}

function hasStock(product: Product, location: string) {
  return (product.stock[location as StockLocation] ?? 0) > 0;
}

function passes(product: Product, filters: Filters, except?: keyof Filters | "tree") {
  if (except !== "brand" && filters.brand.length && !filters.brand.includes(product.brand)) return false;
  if (except !== "tree" && except !== "category" && except !== "subcategory") {
    if (!matchesCategoryTree(product, filters.category, filters.subcategory)) return false;
  }
  if (except !== "color" && filters.color.length && !filters.color.includes(product.color)) return false;
  if (except !== "size" && filters.size.length && !filters.size.includes(product.size)) return false;
  if (except !== "availability" && filters.availability.length && !filters.availability.some((location) => hasStock(product, location))) {
    return false;
  }
  return true;
}

function facetValues(products: Product[], pick: (product: Product) => string, selected: string[]) {
  const counts = new Map<string, number>();
  for (const product of products) {
    const value = pick(product);
    if (!value) continue;
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  for (const value of selected) {
    if (value && !counts.has(value)) counts.set(value, 0);
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .filter((facet) => facet.count > 0 || selected.includes(facet.value))
    .sort((a, b) => a.value.localeCompare(b.value));
}

export async function searchCatalogue(query: string, filters: Filters, branch: string, sort: string) {
  const trimmed = query.trim();
  const browsing = !trimmed;
  const products = await listProducts();
  let matchQuery = trimmed;
  let scored = products.map((product) => ({ product, score: browsing ? { exact: 1, relaxed: 1 } : scoreProduct(product, matchQuery) }));
  let anyExact = scored.some((item) => item.score.exact > 0);
  if (!browsing && !anyExact) {
    const tokens = words(trimmed);
    if (tokens.length === 1) {
      const wordsList = dictionary ?? (await catalogueTokens());
      dictionary = wordsList;
      const parts = splitCompound(tokens[0], wordsList);
      if (parts) {
        matchQuery = parts.join(" ");
        scored = products.map((product) => ({ product, score: scoreProduct(product, matchQuery) }));
        anyExact = scored.some((item) => item.score.exact > 0);
      }
    }
  }
  const relaxed = !browsing && !anyExact && scored.some((item) => item.score.relaxed > 0);
  const hits: SearchHit[] = scored
    .filter((item) => (anyExact || browsing ? item.score.exact : item.score.relaxed) > 0)
    .map((item) => ({ ...item.product, score: anyExact || browsing ? item.score.exact : item.score.relaxed }));

  const filtered = hits.filter((product) => passes(product, filters));
  const sorted = [...filtered].sort((a, b) => compareHits(a, b, sort));

  const pool = (except: keyof Filters | "tree") => hits.filter((product) => passes(product, filters, except));
  const availability = availabilityOrder(branch).map((location) => ({
    value: location,
    count: pool("availability").filter((product) => hasStock(product, location)).length,
  }));

  return {
    query: trimmed,
    relaxed,
    total: sorted.length,
    unfilteredTotal: hits.length,
    hits: sorted,
    facets: {
      brand: facetValues(pool("brand"), (product) => product.brand, filters.brand),
      category: facetValues(pool("category"), (product) => product.category, filters.category),
      subcategory: facetValues(pool("subcategory"), (product) => product.subCategory, filters.subcategory),
      categoryTree: buildCategoryTree(pool("tree"), filters.category, filters.subcategory),
      color: facetValues(pool("color"), (product) => product.color, filters.color),
      size: facetValues(pool("size"), (product) => product.size, filters.size),
      availability,
    },
  };
}

function compareHits(a: SearchHit, b: SearchHit, sort: string) {
  if (sort === "name") return a.title.localeCompare(b.title) || a.sku.localeCompare(b.sku);
  if (sort === "sku") return a.sku.localeCompare(b.sku);
  if (sort === "stock") {
    const stockA = Object.values(a.stock).reduce((sum, qty) => sum + qty, 0);
    const stockB = Object.values(b.stock).reduce((sum, qty) => sum + qty, 0);
    return stockB - stockA || a.title.localeCompare(b.title);
  }
  return b.score - a.score || a.title.localeCompare(b.title);
}

let dictionary: string[] | null = null;

export function resetSearchIndex() {
  dictionary = null;
}

const DIFFERENT_PARTS = new Set(["towbar:towball", "towball:towbar"]);
const MISSPELLINGS = new Set(["headlght", "alternater"]);

async function catalogueCorrection(query: string) {
  const tokens = words(query);
  const wordsList = dictionary ?? (await catalogueTokens());
  dictionary = wordsList;
  for (const token of tokens) {
    if (token.length < 4 || wordsList.includes(token)) continue;
    const near = wordsList.find(
      (word) => word.length >= 4 && Math.abs(word.length - token.length) <= 1 && levenshtein(token, word) === 1,
    );
    if (near) return { kind: "spelling" as const, term: near };
    const synonym = (SYNONYMS[token] ?? []).find((item) => wordsList.includes(item) && !DIFFERENT_PARTS.has(`${token}:${item}`));
    if (synonym) return { kind: MISSPELLINGS.has(token) ? "spelling" as const : "synonym" as const, term: synonym };
  }
  return null;
}

export async function suggestionKind(query: string) {
  const correction = await catalogueCorrection(query);
  if (correction) return correction;
  if (/\b(wiring|category)\b/i.test(query)) return { kind: "category" as const, term: "" };
  return { kind: "missing" as const, term: "" };
}

export async function closestTerm(query: string) {
  const tokens = words(query);
  const wordsList = dictionary ?? (await catalogueTokens());
  dictionary = wordsList;
  const suggestions: string[] = [];
  for (const token of tokens) {
    if (token.length < 4 || wordsList.includes(token)) continue;
    const synonym = (SYNONYMS[token] ?? []).find((item) => wordsList.includes(item));
    if (synonym) {
      suggestions.push(synonym);
      continue;
    }
    const near = wordsList.find(
      (word) => word.length >= 4 && Math.abs(word.length - token.length) <= 1 && levenshtein(token, word) === 1,
    );
    if (near) suggestions.push(near);
  }
  return [...new Set(suggestions)].slice(0, 3);
}

