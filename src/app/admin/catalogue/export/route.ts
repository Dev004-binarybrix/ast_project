import { getCurrentUser } from "@/lib/current";
import { productCatalogueXlsx } from "@/lib/product-import";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return new Response("Sign in as an administrator to export the catalogue.", { status: 401 });
  }
  return new Response(await productCatalogueXlsx(), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="ast-product-catalogue.xlsx"',
    },
  });
}
