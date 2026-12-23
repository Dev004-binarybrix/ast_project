import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminShell } from "@/components/admin-shell";
import { getCurrentUser } from "@/lib/current";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/search");
  return <AdminShell user={user}>{children}</AdminShell>;
}
