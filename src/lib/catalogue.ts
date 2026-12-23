import { eq, sql } from "drizzle-orm";
import { existsSync } from "fs";
import { dataFile, readJsonFile } from "./data-file";
import { getDb } from "./db";
import { ensureStockSchema } from "./db/ensure";
import { products as productsTable, stock as stockTable } from "./db/schema";
import { STOCK_LOCATIONS, type Product, type Spec, type StockLocation } from "./types";
import { buildCategoryTree } from "./category-tree";

function emptyStock(): Record<StockLocation, number> {
  return { Highgate: 0, Kingswinford: 0, Smethwick: 0, Halesowen: 0, Supplier: 0, Bulk: 0 };
}

function asStringArray(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function asSpecs(value: unknown): Spec[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const spec = item as { label?: unknown; value?: unknown };
    if (typeof spec.label !== "string" || typeof spec.value !== "string") return [];
    return [{ label: spec.label, value: spec.value }];
  });
}

function normalize(product: Product): Product {
  return {
    ...product,
    subCategory: product.subCategory ?? "",
    images: Array.isArray(product.images) ? product.images : [],
    oeNumbers: Array.isArray(product.oeNumbers) ? product.oeNumbers : [],
    specs: Array.isArray(product.specs) ? product.specs : [],
    stock: { ...emptyStock(), ...product.stock },
  };
}

function toProduct(
  row: typeof productsTable.$inferSelect,
  quantities: Map<string, number>,
): Product {
  const stock = emptyStock();
  for (const location of STOCK_LOCATIONS) {
    stock[location] = quantities.get(location) ?? 0;
  }
  return {
    sku: row.sku,
    title: row.title,
    brand: row.brand,
    category: row.category,
    subCategory: row.subCategory ?? "",
    color: row.color ?? "",
    size: row.size ?? "",
    oeNumbers: asStringArray(row.oeNumbers),
    description: row.description ?? "",
    howTo: row.howTo ?? "",
    specs: asSpecs(row.specs),
    images: asStringArray(row.images),
    stock,
  };
}

async function seedFromJsonIfEmpty() {
  const db = getDb();
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(productsTable);
  if (count > 0) return;
  const file = dataFile("products.json");
  if (!existsSync(file)) return;
  const stored = readJsonFile<Product[]>(file);
  if (!Array.isArray(stored) || stored.length === 0) return;
  await saveProducts(stored.map(normalize));
}

let seeded: Promise<void> | null = null;

async function ready() {
  await ensureStockSchema();
  if (!seeded) {
    seeded = seedFromJsonIfEmpty().catch((error) => {
      seeded = null;
      throw error;
    });
  }
  await seeded;
}

export function defaultHowTo(_category: string) {
  return "Check the part number, title and fitting notes before the part leaves the shelf.";
}

export async function listProducts(): Promise<Product[]> {
  await ready();
  const db = getDb();
  const [rows, stockRows] = await Promise.all([
    db.select().from(productsTable),
    db.select().from(stockTable),
  ]);
  const bySku = new Map<string, Map<string, number>>();
  for (const row of stockRows) {
    const current = bySku.get(row.sku) ?? new Map<string, number>();
    current.set(row.location, row.quantity);
    bySku.set(row.sku, current);
  }
  return rows
    .map((row) => toProduct(row, bySku.get(row.sku) ?? new Map()))
    .sort((a, b) => a.sku.localeCompare(b.sku));
}

export async function saveProducts(products: Product[]) {
  await ensureStockSchema();
  const db = getDb();
  const next = products.map(normalize);
  await db.transaction(async (tx) => {
    await tx.delete(stockTable);
    await tx.delete(productsTable);
    for (let index = 0; index < next.length; index += 100) {
      const chunk = next.slice(index, index + 100);
      await tx.insert(productsTable).values(
        chunk.map((product) => ({
          sku: product.sku,
          title: product.title,
          brand: product.brand,
          category: product.category,
          subCategory: product.subCategory,
          color: product.color,
          size: product.size,
          oeNumbers: product.oeNumbers,
          description: product.description,
          howTo: product.howTo,
          specs: product.specs,
          images: product.images,
        })),
      );
      await tx.insert(stockTable).values(
        chunk.flatMap((product) =>
          STOCK_LOCATIONS.map((location) => ({
            sku: product.sku,
            location,
            quantity: product.stock[location] ?? 0,
          })),
        ),
      );
    }
  });
}

export async function getProduct(sku: string) {
  await ready();
  const key = decodeURIComponent(sku).toLowerCase();
  const db = getDb();
  const [row] = await db
    .select()
    .from(productsTable)
    .where(sql`lower(${productsTable.sku}) = ${key}`)
    .limit(1);
  if (!row) return null;
  const stockRows = await db.select().from(stockTable).where(eq(stockTable.sku, row.sku));
  const quantities = new Map(stockRows.map((item) => [item.location, item.quantity]));
  return toProduct(row, quantities);
}

export async function listCategories() {
  const counts = new Map<string, number>();
  for (const product of await listProducts()) {
    const name = product.category.trim();
    if (!name) continue;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function listCategoryTree() {
  return buildCategoryTree(await listProducts()).map((node) => ({
    name: node.value,
    count: node.count,
    children: node.children.map((child) => ({ name: child.value, count: child.count })),
  }));
}

export async function catalogueTokens() {
  const tokens = new Set<string>();
  for (const product of await listProducts()) {
    const blob = [product.title, product.brand, product.category, product.subCategory, product.sku, product.color, product.size, ...product.oeNumbers].join(" ");
    for (const token of blob.toLowerCase().split(/[^a-z0-9]+/)) {
      if (token.length > 2) tokens.add(token);
    }
  }
  return [...tokens];
}
