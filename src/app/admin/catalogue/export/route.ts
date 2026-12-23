import { getCurrentUser } from "@/lib/current";
import { productCatalogueCsv } from "@/lib/product-import";
import { readyUsers } from "@/lib/users";

export async function GET() {
  await readyUsers();
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return new Response("Sign in as an administrator to export the catalogue.", { status: 401 });
  }
  return new Response(productCatalogueCsv(), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ast-product-catalogue.csv"',
    },
  });
}
