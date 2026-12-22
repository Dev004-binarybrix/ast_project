"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyPassword } from "./password";
import { openSession, sealSession } from "./session-token";
import { BRANCHES } from "./types";
import {
  createUser,
  deleteUser,
  getUserById,
  getUserByUsername,
  isBranch,
  readyUsers,
  resetUserPassword,
  setUserEnabled,
  touchSignIn,
} from "./users";

export type ActionState = { error?: string; ok?: boolean } | null;

const sessionCookie = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production",
  maxAge: 60 * 60 * 24 * 7,
};

async function requireAdmin() {
  await readyUsers();
  const jar = await cookies();
  const session = openSession(jar.get("ast_session")?.value);
  const user = session ? getUserById(session.uid) : null;
  if (!user || !user.enabled || user.role !== "admin") redirect("/login");
  return user;
}

export async function loginAction(formData: FormData) {
  await readyUsers();
  const username = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!username.trim() || !password) redirect("/login?error=invalid");
  const user = getUserByUsername(username);
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    redirect("/login?error=invalid");
  }
  if (!user.enabled) redirect("/login?error=disabled");
  touchSignIn(user.id);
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

export async function setEnabledAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const enabled = formData.get("enabled") === "true";
  if (id === admin.id && !enabled) return;
  setUserEnabled(id, enabled);
  revalidatePath("/admin/users");
}

export async function deleteUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (id === admin.id) return { error: "You cannot delete your own account." };
  try {
    deleteUser(id);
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
