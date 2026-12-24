import { boolean, integer, jsonb, pgTable, primaryKey, text } from "drizzle-orm/pg-core";
import type { Spec } from "../types";

export const products = pgTable("products", {
  sku: text("sku").primaryKey(),
  title: text("title").notNull(),
  brand: text("brand").notNull(),
  category: text("category").notNull(),
  subCategory: text("sub_category").notNull().default(""),
  color: text("color").notNull().default(""),
  size: text("size").notNull().default(""),
  oeNumbers: jsonb("oe_numbers").$type<string[]>().notNull(),
  description: text("description").notNull().default(""),
  howTo: text("how_to").notNull().default(""),
  specs: jsonb("specs").$type<Spec[]>().notNull(),
  images: jsonb("images").$type<string[]>().notNull(),
});

export const stock = pgTable(
  "stock",
  {
    sku: text("sku")
      .notNull()
      .references(() => products.sku, { onDelete: "cascade" }),
    location: text("location").notNull(),
    quantity: integer("quantity").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.sku, table.location] })],
);

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull(),
  branch: text("branch").notNull(),
  enabled: boolean("enabled").notNull().default(true),
  lastSignIn: text("last_sign_in"),
  createdAt: text("created_at").notNull(),
  perPage: integer("per_page").notNull().default(12),
});

export const searchLogs = pgTable("search_logs", {
  id: text("id").primaryKey(),
  query: text("query").notNull(),
  userId: text("user_id").notNull(),
  userName: text("user_name").notNull(),
  branch: text("branch"),
  createdAt: text("created_at").notNull(),
  suggestions: jsonb("suggestions").$type<string[]>().notNull(),
});

export const searchHistory = pgTable("search_history", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  query: text("query").notNull(),
  createdAt: text("created_at").notNull(),
});
