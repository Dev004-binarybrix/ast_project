import { existsSync, readFileSync } from "fs";
import path from "path";
import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
import { Client, Pool } from "pg";
import { products as productsTable, stock as stockTable } from "../src/lib/db/schema";
import { STOCK_LOCATIONS, type Product } from "../src/lib/types";

function loadEnvFile(name: string) {
  const file = path.join(process.cwd(), name);
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const index = trimmed.indexOf("=");
    if (index < 1) continue;
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim().replace(/^['"]|['"]$/g, "");
    if (!process.env[key]) process.env[key] = value;
  }
}

function emptyStock() {
  return { Highgate: 0, Kingswinford: 0, Smethwick: 0, Halesowen: 0, Supplier: 0, Bulk: 0 };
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

async function ensureDatabase(url: string) {
  const parsed = new URL(url);
  const database = decodeURIComponent(parsed.pathname.replace(/^\//, ""));
  if (!database) throw new Error("DATABASE_URL must include a database name.");
  const adminUrl = new URL(url);
  adminUrl.pathname = "/postgres";
  const admin = new Client({ connectionString: adminUrl.toString() });
  await admin.connect();
  const existing = await admin.query("SELECT 1 FROM pg_database WHERE datname = $1", [database]);
  if (existing.rowCount === 0) {
    await admin.query(`CREATE DATABASE ${database.replaceAll('"', '""')}`);
    console.log(`created database ${database}`);
  } else {
    console.log(`database ${database} already exists`);
  }
  await admin.end();
}

async function ensureSchema(pool: Pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      sku text PRIMARY KEY,
      title text NOT NULL,
      brand text NOT NULL,
      category text NOT NULL,
      sub_category text NOT NULL DEFAULT '',
      color text NOT NULL DEFAULT '',
      size text NOT NULL DEFAULT '',
      oe_numbers jsonb NOT NULL DEFAULT '[]'::jsonb,
      description text NOT NULL DEFAULT '',
      how_to text NOT NULL DEFAULT '',
      specs jsonb NOT NULL DEFAULT '[]'::jsonb,
      images jsonb NOT NULL DEFAULT '[]'::jsonb
    );
    CREATE TABLE IF NOT EXISTS stock (
      sku text NOT NULL REFERENCES products(sku) ON DELETE CASCADE,
      location text NOT NULL,
      quantity integer NOT NULL DEFAULT 0,
      PRIMARY KEY (sku, location)
    );
    CREATE TABLE IF NOT EXISTS users (
      id text PRIMARY KEY,
      name text NOT NULL,
      username text NOT NULL UNIQUE,
      password_hash text NOT NULL,
      role text NOT NULL,
      branch text NOT NULL,
      enabled boolean NOT NULL DEFAULT true,
      last_sign_in text,
      created_at text NOT NULL
    );
    CREATE TABLE IF NOT EXISTS search_logs (
      id text PRIMARY KEY,
      query text NOT NULL,
      user_id text NOT NULL,
      user_name text NOT NULL,
      branch text,
      created_at text NOT NULL,
      suggestions jsonb NOT NULL DEFAULT '[]'::jsonb
    );
    CREATE TABLE IF NOT EXISTS search_history (
      id text PRIMARY KEY,
      user_id text NOT NULL,
      query text NOT NULL,
      created_at text NOT NULL
    );
    CREATE INDEX IF NOT EXISTS products_category_idx ON products (category);
    CREATE INDEX IF NOT EXISTS products_brand_idx ON products (brand);
    CREATE INDEX IF NOT EXISTS search_logs_created_idx ON search_logs (created_at DESC);
    CREATE INDEX IF NOT EXISTS search_history_user_idx ON search_history (user_id, created_at DESC);
  `);
}

async function main() {
  loadEnvFile(".env.local");
  loadEnvFile(".env");
  const url = process.env.DATABASE_URL?.trim();
  if (!url) throw new Error("DATABASE_URL is not set.");

  const host = new URL(url).hostname;
  const local = host === "127.0.0.1" || host === "localhost";
  if (local) await ensureDatabase(url);
  const pool = new Pool({
    connectionString: url,
    ssl: local ? undefined : { rejectUnauthorized: true },
  });
  await ensureSchema(pool);
  const db = drizzle(pool);

  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(productsTable);
  if (count > 0) {
    console.log(`products already loaded: ${count}`);
    await pool.end();
    return;
  }

  const file = path.join(process.cwd(), "data", "products.json");
  if (!existsSync(file)) {
    console.log("no data/products.json to load");
    await pool.end();
    return;
  }
  const stored = JSON.parse(readFileSync(file, "utf8")) as Product[];
  const next = stored.map(normalize);
  await db.transaction(async (tx) => {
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
  console.log(`loaded ${next.length} products`);
  await pool.end();
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
