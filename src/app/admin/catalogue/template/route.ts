import { getCurrentUser } from "@/lib/current";
import { productImportTemplateXlsx } from "@/lib/product-import";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return new Response("Sign in as an administrator to download the product import template.", { status: 401 });
  }
  return new Response(await productImportTemplateXlsx(), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="ast-product-import-template.xlsx"',
    },
  });
}
