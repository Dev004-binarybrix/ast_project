import { getCurrentUser } from "@/lib/current";
import { productImportTemplateCsv } from "@/lib/product-import";
import { readyUsers } from "@/lib/users";

export async function GET() {
  await readyUsers();
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return new Response("Sign in as an administrator to download the product import template.", { status: 401 });
  }
  return new Response(productImportTemplateCsv(), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ast-product-import-template.csv"',
    },
  });
}
