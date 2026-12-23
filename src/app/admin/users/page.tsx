import { UsersAdmin } from "@/components/users-admin";
import { getCurrentUser } from "@/lib/current";
import { listUsers } from "@/lib/users";
import { redirect } from "next/navigation";

export default async function AdminUsersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return <UsersAdmin users={await listUsers()} currentId={user.id} />;
}
