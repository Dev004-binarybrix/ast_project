"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { listProducts, saveProducts } from "./catalogue";
import { verifyPassword } from "./password";
import { parseCatalogueFile } from "./product-import";
import { resetSearchIndex } from "./search";
import { openSession, sealSession } from "./session-token";
import { BRANCHES } from "./types";
import type { Product } from "./types";
import {
  createUser,
  deleteUser,
  getUserById,
  getUserByUsername,
  isBranch,
  readyUsers,
  resetUserPassword,
  setUserEnabled,
  setUserPerPage,
  touchSignIn,
} from "./users";

export type ActionState = { error?: string; ok?: boolean; message?: string; enabled?: boolean } | null;

export type ImportActionState = {
  error?: string;
  ok?: boolean;
  added?: number;
  updated?: number;
  total?: number;
  replaced?: boolean;
  issues?: { row: number; message: string }[];
} | null;

const sessionCookie = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production",
  maxAge: 60 * 60 * 24 * 7,
};

async function requireSignedIn() {
  const jar = await cookies();
  await readyUsers();
  const session = openSession(jar.get("ast_session")?.value);
  const user = session ? await getUserById(session.uid) : null;
  if (!user || !user.enabled) redirect("/login");
  return user;
}

export async function savePerPageAction(perPage: number) {
  const user = await requireSignedIn();
  await setUserPerPage(user.id, perPage);
  revalidatePath("/results");
}

async function requireAdmin() {
  const jar = await cookies();
  await readyUsers();
  const session = openSession(jar.get("ast_session")?.value);
  const user = session ? await getUserById(session.uid) : null;
  if (!user || !user.enabled || user.role !== "admin") redirect("/login");
  return user;
}

export async function loginAction(formData: FormData) {
  await readyUsers();
  const username = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!username.trim() || !password) redirect("/login?error=invalid");
  const user = await getUserByUsername(username);
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    redirect("/login?error=invalid");
  }
  if (!user.enabled) redirect("/login?error=disabled");
  await touchSignIn(user.id);
  const jar = await cookies();
  jar.set("ast_session", sealSession(user.id, user.role), sessionCookie);
  redirect(user.role === "admin" ? "/admin/users" : "/search");
}

export async function logoutAction() {
  const jar = await cookies();
  jar.delete("ast_session");
  redirect("/login");
}

export async function setBranchAction(formData: FormData) {
  const branch = String(formData.get("branch") ?? "");
  if (!(BRANCHES as readonly string[]).includes(branch)) return;
  const jar = await cookies();
  jar.set("ast_branch", branch, { ...sessionCookie, httpOnly: true });
  const returnTo = String(formData.get("returnTo") ?? "/search");
  redirect(returnTo.startsWith("/") ? returnTo : "/search");
}

export async function createUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const branch = String(formData.get("branch") ?? "");
  const enabled = formData.get("enabled") !== "false";
  if (name.length < 2) return { error: "Enter the person's name." };
  const email = username.includes("@");
  if (email ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(username) || username.length > 64 : !/^[a-z0-9._]{3,32}$/.test(username)) {
    return { error: "Enter a username, or an email address." };
  }
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (!isBranch(branch)) return { error: "Choose a branch." };
  try {
    await createUser({ name, username, password, role: "staff", branch, enabled });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not create the user." };
  }
  revalidatePath("/admin/users");
  return { ok: true };
}

export async function setEnabledAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const enabled = formData.get("enabled") === "true";
  if (id === admin.id && !enabled) return { error: "You cannot disable your own account." };
  try {
    const user = await getUserById(id);
    if (!user) return { error: "User not found." };
    await setUserEnabled(id, enabled);
    revalidatePath("/admin/users");
    return {
      ok: true,
      enabled,
      message: enabled ? `${user.name} can sign in again.` : `${user.name} can no longer sign in.`,
    };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not update the user." };
  }
}

export async function deleteUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (id === admin.id) return { error: "You cannot delete your own account." };
  try {
    await deleteUser(id);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not delete the user." };
  }
  revalidatePath("/admin/users");
  return { ok: true };
}

export async function resetPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const password = String(formData.get("password") ?? "");
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  try {
    await resetUserPassword(id, password);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not reset the password." };
  }
  revalidatePath("/admin/users");
  return { ok: true };
}

function mergeProducts(current: Product[], incoming: Product[], keepStock: boolean) {
  const next = [...current];
  const indexBySku = new Map(next.map((product, index) => [product.sku.toLowerCase(), index]));
  let added = 0;
  let updated = 0;
  for (const product of incoming) {
    const key = product.sku.toLowerCase();
    const existing = indexBySku.get(key);
    if (existing === undefined) {
      indexBySku.set(key, next.length);
      next.push(product);
      added += 1;
    } else {
      next[existing] = keepStock ? { ...product, stock: next[existing].stock } : product;
      updated += 1;
    }
  }
  return { next, added, updated };
}

export async function importCatalogueAction(_prev: ImportActionState, formData: FormData): Promise<ImportActionState> {
  await requireAdmin();
  const file = formData.get("file");
  const mode = String(formData.get("mode") ?? "merge");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose an Excel or CSV file to import." };
  if (file.size > 8 * 1024 * 1024) return { error: "The import file must be 8 MB or smaller." };
  const name = file.name.toLowerCase();
  const excel = name.endsWith(".xlsx") || file.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  const csv = name.endsWith(".csv") || file.type === "text/csv" || file.type === "application/vnd.ms-excel";
  if (!excel && !csv) {
    return { error: "Import an .xlsx or .csv file that matches the product template." };
  }

  const parsed = parseCatalogueFile(Buffer.from(await file.arrayBuffer()), file.name);
  if (parsed.issues.length) {
    return {
      error: `The file was not imported. Fix ${parsed.issues.length} ${parsed.issues.length === 1 ? "problem" : "problems"} and try again.`,
      issues: parsed.issues.slice(0, 20),
    };
  }

  if (mode === "replace") {
    await saveProducts(parsed.products);
    resetSearchIndex();
    revalidatePath("/admin/catalogue");
    revalidatePath("/search");
    revalidatePath("/results");
    revalidatePath("/product", "layout");
    return { ok: true, replaced: true, added: parsed.products.length, updated: 0, total: parsed.products.length };
  }

  const merged = mergeProducts(await listProducts(), parsed.products, !parsed.hasStock);
  await saveProducts(merged.next);
  resetSearchIndex();
  revalidatePath("/admin/catalogue");
  revalidatePath("/search");
  revalidatePath("/results");
  revalidatePath("/product", "layout");
  return { ok: true, replaced: false, added: merged.added, updated: merged.updated, total: merged.next.length };
}
