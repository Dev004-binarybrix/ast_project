import { getPool } from "./index";

const SCHEMA_LOCK = 87236401;

let ready: Promise<void> | null = null;

export function ensureStockSchema() {
  if (!ready) {
    ready = createSchema().catch((error) => {
      ready = null;
      throw error;
    });
  }
  return ready;
}

async function createSchema() {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock($1)", [SCHEMA_LOCK]);
    await client.query(`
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
        created_at text NOT NULL,
        per_page integer NOT NULL DEFAULT 12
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
      ALTER TABLE users ADD COLUMN IF NOT EXISTS per_page integer NOT NULL DEFAULT 12;
    `);
    await client.query("COMMIT");
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // The connection may already be closed after a failed query.
    }
    throw error;
  } finally {
    client.release();
  }
}
