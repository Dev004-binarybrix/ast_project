import { DEMO_PASSWORD } from "./constants";
import { dataFile, readJsonFile, writeJsonFile } from "./data-file";
import { hashPassword } from "./password";
import type { AccountBranch, PublicUser, Role, User } from "./types";
import { ACCOUNT_BRANCHES, ROLES } from "./types";

const file = dataFile("users.json");
let memory: User[] | null = null;

function at(daysAgo: number, hours: number, minutes: number) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hours, minutes, 0, 0);
  return date.toISOString();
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

let seeding: Promise<void> | null = null;

export function readyUsers() {
  if (memory) return Promise.resolve();
  const stored = readJsonFile<User[]>(file);
  if (stored) {
    memory = stored;
    return Promise.resolve();
  }
  if (!seeding) {
    seeding = (async () => {
      memory = await seedUsers();
      writeJsonFile(file, memory);
    })();
  }
  return seeding;
}

function read(): User[] {
  if (!memory) {
    const stored = readJsonFile<User[]>(file);
    if (!stored) throw new Error("Users store is not ready");
    memory = stored;
  }
  return memory;
}

function write(users: User[]) {
  memory = users;
  writeJsonFile(file, users);
}

export function toPublic(user: User): PublicUser {
  const { passwordHash, ...publicUser } = user;
  void passwordHash;
  return publicUser;
}

export function listUsers() {
  return read().map(toPublic);
}

export function getUserById(id: string) {
  return read().find((user) => user.id === id) ?? null;
}

export function getUserByUsername(username: string) {
  const key = username.trim().toLowerCase();
  return read().find((user) => user.username === key) ?? null;
}

export function touchSignIn(id: string) {
  const users = read();
  const user = users.find((item) => item.id === id);
  if (!user) return;
  user.lastSignIn = new Date().toISOString();
  write(users);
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
  const users = read();
  const username = input.username.trim().toLowerCase();
  if (users.some((user) => user.username === username)) {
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
  users.push(user);
  write(users);
  return toPublic(user);
}

export function setUserEnabled(id: string, enabled: boolean) {
  const users = read();
  const user = users.find((item) => item.id === id);
  if (!user) throw new Error("User not found.");
  user.enabled = enabled;
  write(users);
}

export async function resetUserPassword(id: string, password: string) {
  const users = read();
  const user = users.find((item) => item.id === id);
  if (!user) throw new Error("User not found.");
  user.passwordHash = await hashPassword(password);
  write(users);
}

export function deleteUser(id: string) {
  const users = read();
  const next = users.filter((user) => user.id !== id);
  if (next.length === users.length) throw new Error("User not found.");
  write(next);
}
