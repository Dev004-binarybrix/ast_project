import { defaultHowTo, listProducts } from "./catalogue";
import { invalidImageRefs, parseImageList } from "./images";
import type { Product, StockLocation } from "./types";
import { STOCK_LOCATIONS } from "./types";
import { isXlsx, readXlsx, writeXlsx, type SheetTable } from "./xlsx";

export const IMPORT_COLUMNS = [
  { key: "sku", label: "sku", required: true, example: "SWCWB2", notes: "Unique part number. Used as the product ID in search and on the product page." },
  { key: "title", label: "title", required: true, example: "Car Wash Brush", notes: "Product name shown in results and on the product page." },
  { key: "brand", label: "brand", required: true, example: "Streetwize", notes: "Brand used by the Brand filter. Keep spelling consistent." },
  { key: "category", label: "category", required: true, example: "Exterior", notes: "Category used by the Category filter. Body Parts, Interior, Exterior, Lighting, Fluids, or Electrical." },
  { key: "sub_category", label: "sub_category", required: false, example: "Car Wash Brushes", notes: "Streetwize catalogue sub-category. Used by the Sub-category filter." },
  { key: "color", label: "color", required: false, example: "Black", notes: "Colour used by the Color filter. Leave blank if the product has no colour." },
  { key: "size", label: "size", required: false, example: "1.2m", notes: "Size, pack, side or length used by the Size filter." },
  { key: "oe_numbers", label: "oe_numbers", required: false, example: "5Q1061500, HL700", notes: "OE or cross-reference numbers. Separate several numbers with a comma." },
  { key: "description", label: "description", required: false, example: "A telescopic flow-through brush for cars, vans and caravans.", notes: "Full product description shown on the product page." },
  { key: "how_to", label: "how_to", required: false, example: "How-to video: https://www.youtube.com/watch?v=IzE12--y5qo", notes: "How-to Guide text shown on the product page." },
  { key: "fitment", label: "fitment", required: false, example: "Comes with a universal hose connector.", notes: "Vehicle or fitting note. Shown next to size on the product page." },
  { key: "specs", label: "specs", required: false, example: "Barcode:5026637642395 | Carton Qty:12", notes: "Extra spec rows. Use Label:Value pairs separated by a pipe (|)." },
  { key: "image_urls", label: "image_urls", required: false, example: "https://example.com/SWCWB2-01.jpg,https://example.com/SWCWB2-02.jpg", notes: "Product image links, comma-separated. The first image is the main image. Pipe-separated URLs and local /products files are also accepted." },
] as const;

export type ImportColumnKey = (typeof IMPORT_COLUMNS)[number]["key"];

const COLUMN_ALIASES: Record<string, ImportColumnKey> = {
  images: "image_urls",
  image: "image_urls",
  subcategory: "sub_category",
};

const SKIP_SPEC_LABELS = new Set(["Brand", "Category", "Sub-category", "Color", "Size", "Part number", "OE / cross-ref", "Fitment"]);

const STOCK_COLUMNS: Record<(typeof STOCK_LOCATIONS)[number], string> = {
  Highgate: "stock_highgate",
  Kingswinford: "stock_kingswinford",
  Smethwick: "stock_smethwick",
  Halesowen: "stock_halesowen",
  Supplier: "stock_supplier",
  Bulk: "stock_bulk",
};

const COLUMN_GUIDE: string[][] = [
  ["Column", "Required", "What to enter"],
  ["sku", "Yes", "Unique part number"],
  ["title", "Yes", "Product name"],
  ["brand", "Yes", "Brand, spelled the same way each time"],
  ["category", "Yes", "Body Parts, Interior, Exterior, Lighting, Fluids, or Electrical"],
  ["sub_category", "Added", "Streetwize catalogue sub-category the product sits in"],
  ["color", "No", "Colour, or blank"],
  ["size", "No", "Size, pack, side, or length"],
  ["oe_numbers", "No", "OE / cross-ref numbers, comma-separated"],
  ["description", "No", "Full product description"],
  ["how_to", "No", "How-to Guide text"],
  ["fitment", "No", "Fitting / vehicle note"],
  ["specs", "No", "Extra specs as Label:Value | Label:Value"],
  ["image_urls", "Added", "All product image links, comma-separated, no spaces; the first one is the main image"],
];

function specValue(product: Product, label: string) {
  return product.specs.find((spec) => spec.label === label)?.value ?? "";
}

function extraSpecs(product: Product) {
  return product.specs
    .filter((spec) => !SKIP_SPEC_LABELS.has(spec.label))
    .map((spec) => `${spec.label}:${spec.value}`)
    .join(" | ");
}

export function productImportRow(product: Product): Record<ImportColumnKey, string> {
  return {
    sku: product.sku,
    title: product.title,
    brand: product.brand,
    category: product.category,
    sub_category: product.subCategory ?? "",
    color: product.color,
    size: product.size,
    oe_numbers: product.oeNumbers.join(", "),
    description: product.description,
    how_to: product.howTo,
    fitment: specValue(product, "Fitment"),
    specs: extraSpecs(product),
    image_urls: (product.images ?? []).join(","),
  };
}

function productTable(products: Product[]): string[][] {
  return [IMPORT_COLUMNS.map((column) => column.label), ...products.map((product) => IMPORT_COLUMNS.map((column) => productImportRow(product)[column.key]))];
}

function categoryMapTable(products: Product[]): string[][] {
  const counts = new Map<string, { category: string; subCategory: string; count: number }>();
  for (const product of products) {
    const subCategory = product.subCategory?.trim() || "";
    const category = product.category.trim();
    const key = `${subCategory}||${category}`;
    const current = counts.get(key);
    if (current) current.count += 1;
    else counts.set(key, { category, subCategory, count: 1 });
  }
  const rows = [...counts.values()].sort((a, b) => a.category.localeCompare(b.category) || a.subCategory.localeCompare(b.subCategory));
  return [
    ["Category", "Sub-category", "Products in this file"],
    ...rows.map((row) => [row.category, row.subCategory, String(row.count)]),
  ];
}

function workbookFromProducts(products: Product[]): SheetTable[] {
  return [
    { name: "Products", rows: productTable(products) },
    { name: "Column guide", rows: COLUMN_GUIDE },
    { name: "Category map", rows: categoryMapTable(products) },
  ];
}

const TEMPLATE_EXAMPLES: Product[] = [
  {
    sku: "SWCWB2",
    title: "Car Wash Brush",
    brand: "Streetwize",
    category: "Exterior",
    subCategory: "Car Wash Brushes",
    color: "",
    size: "",
    oeNumbers: [],
    description: "A telescopic flow-through brush that is perfect for cleaning cars, vans, caravans and high-sided vehicles.",
    howTo: "How-to video: https://www.youtube.com/watch?v=IzE12--y5qo",
    specs: [
      { label: "Fitment", value: "Comes with a universal hose connector." },
      { label: "Barcode", value: "5026637642395" },
      { label: "Carton Qty", value: "12" },
    ],
    images: [
      "https://strtw-streetwize-gob2b.b-cdn.net/imagecache/01129deb-8a15-401c-b196-b36700ebc5e0/SWCWB2-01_1200x1200.jpg",
      "https://strtw-streetwize-gob2b.b-cdn.net/imagecache/6768bc27-5e1f-4720-9456-b36700ebc5e0/SWCWB2-02_1200x1200.jpg",
    ],
    stock: { Highgate: 0, Kingswinford: 0, Smethwick: 0, Halesowen: 0, Supplier: 0, Bulk: 0 },
  },
];

export async function productImportTemplateXlsx() {
  const live = await listProducts();
  return writeXlsx(workbookFromProducts(live.length ? live.slice(0, 3) : TEMPLATE_EXAMPLES));
}

export async function productCatalogueXlsx() {
  return writeXlsx(workbookFromProducts(await listProducts()));
}

export type ImportIssue = { row: number; message: string };

export type ParsedCatalogue = {
  products: Product[];
  issues: ImportIssue[];
  hasStock: boolean;
};

function parseCsv(text: string) {
  const input = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    if (quoted) {
      if (char === '"') {
        if (input[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        cell += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
      continue;
    }
    if (char === ",") {
      row.push(cell);
      cell = "";
      continue;
    }
    if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      continue;
    }
    if (char !== "\r") cell += char;
  }

  if (quoted) return { rows, error: "The CSV file has an unclosed quoted value." };
  if (cell.length || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return { rows: rows.filter((item) => item.some((value) => value.trim())), error: null };
}

function parseStock(value: string, column: string, row: number, issues: ImportIssue[]) {
  const trimmed = value.trim();
  if (!trimmed) return 0;
  if (!/^\d+$/.test(trimmed)) {
    issues.push({ row, message: `${column} must be a whole number.` });
    return 0;
  }
  return Number(trimmed);
}

function parseOeNumbers(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseExtraSpecs(value: string, row: number, issues: ImportIssue[]) {
  if (!value.trim()) return [] as Array<[string, string]>;
  const specs: Array<[string, string]> = [];
  for (const part of value.split("|")) {
    const item = part.trim();
    if (!item) continue;
    const split = item.indexOf(":");
    if (split <= 0 || split === item.length - 1) {
      issues.push({ row, message: `specs must use Label:Value pairs separated by |. Problem value: ${item}` });
      continue;
    }
    specs.push([item.slice(0, split).trim(), item.slice(split + 1).trim()]);
  }
  return specs;
}

function emptyStock() {
  return Object.fromEntries(STOCK_LOCATIONS.map((location) => [location, 0])) as Record<StockLocation, number>;
}

function buildImportedProduct(values: Record<ImportColumnKey, string>, extra: Array<[string, string]>, stock: Record<StockLocation, number>): Product {
  const sku = values.sku.trim();
  const title = values.title.trim();
  const brand = values.brand.trim();
  const category = values.category.trim();
  const subCategory = values.sub_category.trim();
  const color = values.color.trim();
  const size = values.size.trim();
  const oeNumbers = parseOeNumbers(values.oe_numbers);
  const fitment = values.fitment.trim();
  const specs = [
    ["Brand", brand],
    ["Category", category],
    ...(subCategory ? [["Sub-category", subCategory] as [string, string]] : []),
    ...(color ? [["Color", color] as [string, string]] : []),
    ...(size ? [["Size", size] as [string, string]] : []),
    ["Part number", sku],
    ...(oeNumbers.length ? [["OE / cross-ref", oeNumbers.join(", ")] as [string, string]] : []),
    ...(fitment ? [["Fitment", fitment] as [string, string]] : []),
    ...extra,
  ].map(([label, value]) => ({ label, value }));

  return {
    sku,
    title,
    brand,
    category,
    subCategory,
    color,
    size,
    oeNumbers,
    description: values.description.trim() || `${title} from ${brand}.`,
    howTo: values.how_to.trim() || defaultHowTo(category),
    specs,
    images: parseImageList(values.image_urls),
    stock,
  };
}

function headerKey(value: string): string {
  const key = value.trim().toLowerCase().replaceAll(" ", "_");
  return COLUMN_ALIASES[key] ?? key;
}

export function parseProductTable(rows: string[][]): ParsedCatalogue {
  const issues: ImportIssue[] = [];
  if (!rows.length) return { products: [], issues: [{ row: 1, message: "The file is empty." }], hasStock: false };

  const header: string[] = rows[0].map(headerKey);
  const indexes = new Map<ImportColumnKey, number>();
  for (const column of IMPORT_COLUMNS) {
    const index = header.indexOf(column.label);
    if (index >= 0) indexes.set(column.key, index);
    else if (column.required) issues.push({ row: 1, message: `Missing required column: ${column.label}` });
  }
  const stockIndexes = Object.fromEntries(
    STOCK_LOCATIONS.map((location) => [location, header.indexOf(STOCK_COLUMNS[location])]),
  ) as Record<StockLocation, number>;
  const hasStock = STOCK_LOCATIONS.some((location) => stockIndexes[location] >= 0);
  if (issues.length) return { products: [], issues, hasStock };

  const products: Product[] = [];
  const seen = new Map<string, number>();

  for (let index = 1; index < rows.length; index += 1) {
    const rowNumber = index + 1;
    const raw = rows[index];
    const values = Object.fromEntries(
      IMPORT_COLUMNS.map((column) => {
        const columnIndex = indexes.get(column.key);
        return [column.key, columnIndex === undefined ? "" : (raw[columnIndex] ?? "").trim()];
      }),
    ) as Record<ImportColumnKey, string>;

    const rowIssues: ImportIssue[] = [];
    if (!values.sku) rowIssues.push({ row: rowNumber, message: "sku is required." });
    if (!values.title) rowIssues.push({ row: rowNumber, message: "title is required." });
    if (!values.brand) rowIssues.push({ row: rowNumber, message: "brand is required." });
    if (!values.category) rowIssues.push({ row: rowNumber, message: "category is required." });

    const skuKey = values.sku.toLowerCase();
    if (skuKey) {
      const previous = seen.get(skuKey);
      if (previous) rowIssues.push({ row: rowNumber, message: `sku ${values.sku} is duplicated on row ${previous}.` });
      else seen.set(skuKey, rowNumber);
    }

    const stock = emptyStock();
    if (hasStock) {
      for (const location of STOCK_LOCATIONS) {
        const columnIndex = stockIndexes[location];
        const rawValue = columnIndex >= 0 ? (raw[columnIndex] ?? "") : "";
        stock[location] = parseStock(rawValue, STOCK_COLUMNS[location], rowNumber, rowIssues);
      }
    }

    const extra = parseExtraSpecs(values.specs, rowNumber, rowIssues);
    const badImages = invalidImageRefs(values.image_urls);
    if (badImages.length) {
      rowIssues.push({ row: rowNumber, message: `image_urls must be https URLs, site paths, or image file names. Problem value: ${badImages[0]}` });
    }
    if (rowIssues.length) {
      issues.push(...rowIssues);
      continue;
    }
    products.push(buildImportedProduct(values, extra, stock));
  }

  if (!products.length && !issues.length) {
    issues.push({ row: 1, message: "The file has a header row but no product rows." });
  }

  return { products, issues, hasStock };
}

export function parseProductCsv(text: string): ParsedCatalogue {
  const parsed = parseCsv(text);
  if (parsed.error) return { products: [], issues: [{ row: 1, message: parsed.error }], hasStock: false };
  return parseProductTable(parsed.rows);
}

export function parseProductWorkbook(buffer: Buffer): ParsedCatalogue {
  try {
    const sheets = readXlsx(buffer);
    const products = sheets.find((sheet) => sheet.name.trim().toLowerCase() === "products") ?? sheets[0];
    return parseProductTable(products.rows);
  } catch (error) {
    return { products: [], issues: [{ row: 1, message: error instanceof Error ? error.message : "The Excel file could not be read." }], hasStock: false };
  }
}

export function parseCatalogueFile(buffer: Buffer, filename: string): ParsedCatalogue {
  if (isXlsx(buffer, filename)) return parseProductWorkbook(buffer);
  return parseProductCsv(buffer.toString("utf8"));
}
