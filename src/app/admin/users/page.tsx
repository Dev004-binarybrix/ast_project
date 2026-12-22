import { UsersAdmin } from "@/components/users-admin";
import { getCurrentUser } from "@/lib/current";
import { listUsers, readyUsers } from "@/lib/users";
import { redirect } from "next/navigation";

export default async function AdminUsersPage() {
  await readyUsers();
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return <UsersAdmin users={listUsers()} currentId={user.id} />;
}
