export const SUBCATEGORY_SEP = "||";

export type CategoryChild = { name: string; count: number };
export type CategoryNode = { name: string; count: number; children: CategoryChild[] };
export type CategoryFacet = { value: string; count: number; children: Array<{ value: string; count: number }> };

export function subcategoryKey(category: string, subcategory: string) {
  return `${category}${SUBCATEGORY_SEP}${subcategory}`;
}

export function parseSubcategoryKey(value: string) {
  const index = value.indexOf(SUBCATEGORY_SEP);
  if (index < 1) return { category: null as string | null, subcategory: value };
  return {
    category: value.slice(0, index),
    subcategory: value.slice(index + SUBCATEGORY_SEP.length),
  };
}

export function subcategoryLabel(value: string) {
  const parsed = parseSubcategoryKey(value);
  return parsed.category ? `${parsed.category} · ${parsed.subcategory}` : parsed.subcategory;
}

export function childSelected(category: string, subcategory: string, selectedCategories: string[], selectedSubs: string[]) {
  if (selectedCategories.includes(category)) return true;
  return selectedSubs.some((value) => {
    const parsed = parseSubcategoryKey(value);
    if (parsed.category) return parsed.category === category && parsed.subcategory === subcategory;
    return parsed.subcategory === subcategory;
  });
}

export function categoryFullySelected(node: CategoryFacet, selectedCategories: string[], selectedSubs: string[]) {
  if (selectedCategories.includes(node.value)) return true;
  if (node.children.length === 0) return false;
  return node.children.every((child) => childSelected(node.value, child.value, selectedCategories, selectedSubs));
}

export function categoryPartlySelected(node: CategoryFacet, selectedCategories: string[], selectedSubs: string[]) {
  if (categoryFullySelected(node, selectedCategories, selectedSubs)) return false;
  return node.children.some((child) => childSelected(node.value, child.value, selectedCategories, selectedSubs));
}

export function matchesCategoryTree(
  product: { category: string; subCategory: string },
  categories: string[],
  subcategories: string[],
) {
  if (!categories.length && !subcategories.length) return true;
  if (categories.includes(product.category)) return true;
  return subcategories.some((value) => {
    const parsed = parseSubcategoryKey(value);
    if (parsed.category) {
      return parsed.category === product.category && parsed.subcategory === product.subCategory;
    }
    return parsed.subcategory === product.subCategory;
  });
}

export function buildCategoryTree(
  products: Array<{ category: string; subCategory: string }>,
  selectedCategories: string[] = [],
  selectedSubs: string[] = [],
): CategoryFacet[] {
  const tree = new Map<string, { count: number; children: Map<string, number> }>();
  for (const product of products) {
    const name = product.category.trim();
    if (!name) continue;
    const node = tree.get(name) ?? { count: 0, children: new Map<string, number>() };
    node.count += 1;
    const child = product.subCategory.trim();
    if (child) node.children.set(child, (node.children.get(child) ?? 0) + 1);
    tree.set(name, node);
  }
  for (const name of selectedCategories) {
    if (name && !tree.has(name)) tree.set(name, { count: 0, children: new Map() });
  }
  for (const value of selectedSubs) {
    const parsed = parseSubcategoryKey(value);
    if (!parsed.category || !parsed.subcategory) continue;
    const node = tree.get(parsed.category) ?? { count: 0, children: new Map<string, number>() };
    if (!node.children.has(parsed.subcategory)) node.children.set(parsed.subcategory, 0);
    tree.set(parsed.category, node);
  }
  return [...tree.entries()]
    .map(([value, node]) => ({
      value,
      count: node.count,
      children: [...node.children.entries()]
        .map(([child, count]) => ({ value: child, count }))
        .filter((child) => child.count > 0 || selectedSubs.includes(subcategoryKey(value, child.value)) || selectedSubs.includes(child.value))
        .sort((a, b) => a.value.localeCompare(b.value)),
    }))
    .filter((node) => node.count > 0 || selectedCategories.includes(node.value) || node.children.length > 0)
    .sort((a, b) => a.value.localeCompare(b.value));
}
