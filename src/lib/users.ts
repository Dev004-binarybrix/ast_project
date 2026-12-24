import { eq, sql } from "drizzle-orm";
import { existsSync } from "fs";
import { DEMO_PASSWORD, PAGE_SIZE, PAGE_SIZE_OPTIONS } from "./constants";
import { dataFile, readJsonFile } from "./data-file";
import { getDb } from "./db";
import { ensureStockSchema } from "./db/ensure";
import { users as usersTable } from "./db/schema";
import { hashPassword } from "./password";
import type { AccountBranch, PublicUser, Role, User } from "./types";
import { ACCOUNT_BRANCHES, ROLES } from "./types";

function at(daysAgo: number, hours: number, minutes: number) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hours, minutes, 0, 0);
  return date.toISOString();
}

function toUser(row: typeof usersTable.$inferSelect): User {
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    passwordHash: row.passwordHash,
    role: row.role as Role,
    branch: row.branch as AccountBranch,
    enabled: row.enabled,
    lastSignIn: row.lastSignIn,
    createdAt: row.createdAt,
  };
}

async function seedUsers(): Promise<User[]> {
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const createdAt = at(40, 9, 0);
  const people: Array<Omit<User, "passwordHash" | "createdAt">> = [
    { id: "u-jilani", name: "Jilani", username: "jilani", role: "admin", branch: "Highgate", enabled: true, lastSignIn: at(0, 9, 12) },
    { id: "u-james", name: "James Wilson", username: "james.w", role: "manager", branch: "Halesowen", enabled: true, lastSignIn: at(0, 8, 47) },
    { id: "u-daniel", name: "Daniel Reed", username: "daniel.reed", role: "staff", branch: "Smethwick", enabled: false, lastSignIn: "2026-11-12T09:20:00.000Z" },
    { id: "u-emily", name: "Emily Clarke", username: "emily.clarke", role: "staff", branch: "Kingswinford", enabled: true, lastSignIn: at(1, 17, 30) },
    { id: "u-tom", name: "Tom Fletcher", username: "tom.f", role: "staff", branch: "Highgate", enabled: true, lastSignIn: at(0, 10, 5) },
    { id: "u-oliver", name: "Oliver Bennett", username: "oliver.b", role: "staff", branch: "Support", enabled: true, lastSignIn: at(0, 7, 58) },
    { id: "u-chris", name: "Chris Walker", username: "chris.w", role: "staff", branch: "Halesowen", enabled: false, lastSignIn: "2026-10-03T11:05:00.000Z" },
    { id: "u-charlotte", name: "Charlotte Hughes", username: "charlotte.h", role: "manager", branch: "Smethwick", enabled: true, lastSignIn: at(1, 12, 14) },
  ];
  return people.map((person) => ({ ...person, passwordHash, createdAt }));
}

async function insertUsers(users: User[]) {
  if (!users.length) return;
  const db = getDb();
  await db
    .insert(usersTable)
    .values(
      users.map((user) => ({
        id: user.id,
        name: user.name,
        username: user.username.trim().toLowerCase(),
        passwordHash: user.passwordHash,
        role: user.role,
        branch: user.branch,
        enabled: user.enabled,
        lastSignIn: user.lastSignIn,
        createdAt: user.createdAt,
      })),
    )
    .onConflictDoNothing();
}

async function seedIfEmpty() {
  const db = getDb();
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(usersTable);
  if (count > 0) return;
  const file = dataFile("users.json");
  const stored = existsSync(file) ? readJsonFile<User[]>(file) : null;
  await insertUsers(Array.isArray(stored) && stored.length ? stored : await seedUsers());
}

let seeding: Promise<void> | null = null;

export async function readyUsers() {
  await ensureStockSchema();
  if (!seeding) {
    seeding = seedIfEmpty().catch((error) => {
      seeding = null;
      throw error;
    });
  }
  await seeding;
}

export function toPublic(user: User): PublicUser {
  const { passwordHash, ...publicUser } = user;
  void passwordHash;
  return publicUser;
}

export async function listUsers() {
  await readyUsers();
  const rows = await getDb().select().from(usersTable);
  return rows.map((row) => toPublic(toUser(row)));
}

export async function getUserById(id: string) {
  await readyUsers();
  const [row] = await getDb().select().from(usersTable).where(eq(usersTable.id, id)).limit(1);
  return row ? toUser(row) : null;
}

export async function getUserByUsername(username: string) {
  await readyUsers();
  const key = username.trim().toLowerCase();
  const [row] = await getDb().select().from(usersTable).where(eq(usersTable.username, key)).limit(1);
  return row ? toUser(row) : null;
}

export async function touchSignIn(id: string) {
  await readyUsers();
  await getDb().update(usersTable).set({ lastSignIn: new Date().toISOString() }).where(eq(usersTable.id, id));
}

export function isPageSize(value: number): value is (typeof PAGE_SIZE_OPTIONS)[number] {
  return PAGE_SIZE_OPTIONS.includes(value as (typeof PAGE_SIZE_OPTIONS)[number]);
}

export async function getUserPerPage(id: string) {
  await readyUsers();
  const [row] = await getDb().select({ perPage: usersTable.perPage }).from(usersTable).where(eq(usersTable.id, id)).limit(1);
  return row && isPageSize(row.perPage) ? row.perPage : PAGE_SIZE;
}

export async function setUserPerPage(id: string, perPage: number) {
  if (!isPageSize(perPage)) return;
  await readyUsers();
  await getDb().update(usersTable).set({ perPage }).where(eq(usersTable.id, id));
}

export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}

export function isBranch(value: string): value is AccountBranch {
  return (ACCOUNT_BRANCHES as readonly string[]).includes(value);
}

export async function createUser(input: {
  name: string;
  username: string;
  password: string;
  role: Role;
  branch: AccountBranch;
  enabled?: boolean;
}) {
  await readyUsers();
  const username = input.username.trim().toLowerCase();
  if (await getUserByUsername(username)) {
    throw new Error("That username is already in use.");
  }
  const user: User = {
    id: `u-${crypto.randomUUID()}`,
    name: input.name.trim(),
    username,
    passwordHash: await hashPassword(input.password),
    role: input.role,
    branch: input.branch,
    enabled: input.enabled ?? true,
    lastSignIn: null,
    createdAt: new Date().toISOString(),
  };
  await insertUsers([user]);
  return toPublic(user);
}

export async function setUserEnabled(id: string, enabled: boolean) {
  await readyUsers();
  const user = await getUserById(id);
  if (!user) throw new Error("User not found.");
  await getDb().update(usersTable).set({ enabled }).where(eq(usersTable.id, id));
}

export async function resetUserPassword(id: string, password: string) {
  await readyUsers();
  const user = await getUserById(id);
  if (!user) throw new Error("User not found.");
  await getDb()
    .update(usersTable)
    .set({ passwordHash: await hashPassword(password) })
    .where(eq(usersTable.id, id));
}

export async function deleteUser(id: string) {
  await readyUsers();
  const deleted = await getDb().delete(usersTable).where(eq(usersTable.id, id)).returning({ id: usersTable.id });
  if (!deleted.length) throw new Error("User not found.");
}
