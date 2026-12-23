import { defaultHowTo, listProducts, SEED_PRODUCTS } from "./catalogue";
import { invalidImageRefs, parseImageList } from "./images";
import type { Product, StockLocation } from "./types";
import { STOCK_LOCATIONS } from "./types";

export const IMPORT_COLUMNS = [
  { key: "sku", label: "sku", required: true, example: "SW-MAT-BLK", notes: "Unique part number. Used as the product ID in search and on the product page." },
  { key: "title", label: "title", required: true, example: "Streetwise Rubber Floor Mat Set", notes: "Product name shown in results and on the product page." },
  { key: "brand", label: "brand", required: true, example: "Streetwise", notes: "Brand used by the Brand filter. Keep spelling consistent." },
  { key: "category", label: "category", required: true, example: "Interior", notes: "Category used by the Category filter. Current values: Body Parts, Interior, Exterior, Lighting, Fluids, Electrical." },
  { key: "color", label: "color", required: false, example: "Black", notes: "Colour used by the Color filter. Leave blank if the product has no colour." },
  { key: "size", label: "size", required: false, example: "Full set", notes: "Size, pack, side or length used by the Size filter. Examples: Pair, 5 L, Left, 22 in." },
  { key: "oe_numbers", label: "oe_numbers", required: false, example: "5Q1061500, HL700", notes: "OE or cross-reference numbers. Separate several numbers with a comma." },
  { key: "description", label: "description", required: false, example: "Heavy-duty trays for front and rear footwells.", notes: "Full product description shown on the product page." },
  { key: "how_to", label: "how_to", required: false, example: "Check the colour and the vehicle row in the title before picking.", notes: "How-to Guide text shown on the product page." },
  { key: "fitment", label: "fitment", required: false, example: "Universal car set", notes: "Vehicle or fitting note. Shown next to size on the product page." },
  { key: "specs", label: "specs", required: false, example: "Material:Rubber | Finish:Textured black", notes: "Extra spec rows. Use Label:Value pairs separated by a pipe (|)." },
  { key: "images", label: "images", required: false, example: "/products/SW-MAT-BLK-1.jpg | https://example.com/sw-mat-blk-2.jpg", notes: "Product image URLs or file paths. Separate several images with a pipe (|). Local files can live in public/products. Leave blank to keep the placeholder image." },
  { key: "stock_highgate", label: "stock_highgate", required: false, example: "4", notes: "Whole-number quantity at Highgate. Blank counts as 0." },
  { key: "stock_kingswinford", label: "stock_kingswinford", required: false, example: "2", notes: "Whole-number quantity at Kingswinford. Blank counts as 0." },
  { key: "stock_smethwick", label: "stock_smethwick", required: false, example: "1", notes: "Whole-number quantity at Smethwick. Blank counts as 0." },
  { key: "stock_halesowen", label: "stock_halesowen", required: false, example: "3", notes: "Whole-number quantity at Halesowen. Blank counts as 0." },
  { key: "stock_supplier", label: "stock_supplier", required: false, example: "6", notes: "Whole-number quantity on supplier order. Blank counts as 0." },
  { key: "stock_bulk", label: "stock_bulk", required: false, example: "12", notes: "Whole-number quantity in Bulk / warehouse. Blank counts as 0." },
] as const;

export type ImportColumnKey = (typeof IMPORT_COLUMNS)[number]["key"];

const SKIP_SPEC_LABELS = new Set(["Brand", "Category", "Color", "Size", "Part number", "OE / cross-ref", "Fitment"]);

function cell(value: string | number) {
  const text = String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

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
    color: product.color,
    size: product.size,
    oe_numbers: product.oeNumbers.join(", "),
    description: product.description,
    how_to: product.howTo,
    fitment: specValue(product, "Fitment"),
    specs: extraSpecs(product),
    images: (product.images ?? []).join(" | "),
    stock_highgate: String(product.stock.Highgate ?? 0),
    stock_kingswinford: String(product.stock.Kingswinford ?? 0),
    stock_smethwick: String(product.stock.Smethwick ?? 0),
    stock_halesowen: String(product.stock.Halesowen ?? 0),
    stock_supplier: String(product.stock.Supplier ?? 0),
    stock_bulk: String(product.stock.Bulk ?? 0),
  };
}

function csvFromRows(rows: Array<Record<ImportColumnKey, string>>) {
  const header = IMPORT_COLUMNS.map((column) => cell(column.label)).join(",");
  const body = rows.map((row) => IMPORT_COLUMNS.map((column) => cell(row[column.key])).join(","));
  return `\uFEFF${[header, ...body].join("\r\n")}\r\n`;
}

const TEMPLATE_IMAGES: Record<string, string> = {
  "SW-MAT-BLK": "/products/SW-MAT-BLK-1.jpg | /products/SW-MAT-BLK-2.jpg",
  "HL-H7-HAL": "/products/HL-H7-HAL-1.jpg",
  "SH-HX-5W30": "/products/SH-HX-5W30-1.jpg",
};

export function productImportTemplateCsv() {
  const examples = SEED_PRODUCTS.filter((product) => product.sku === "SW-MAT-BLK" || product.sku === "HL-H7-HAL" || product.sku === "SH-HX-5W30");
  return csvFromRows(examples.map((product) => ({ ...productImportRow(product), images: TEMPLATE_IMAGES[product.sku] ?? "" })));
}

export function productCatalogueCsv() {
  return csvFromRows(listProducts().map(productImportRow));
}

export type ImportIssue = { row: number; message: string };

export type ParsedCatalogue = {
  products: Product[];
  issues: ImportIssue[];
};

const STOCK_COLUMNS: Record<(typeof STOCK_LOCATIONS)[number], ImportColumnKey> = {
  Highgate: "stock_highgate",
  Kingswinford: "stock_kingswinford",
  Smethwick: "stock_smethwick",
  Halesowen: "stock_halesowen",
  Supplier: "stock_supplier",
  Bulk: "stock_bulk",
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

function buildImportedProduct(values: Record<ImportColumnKey, string>, extra: Array<[string, string]>): Product {
  const sku = values.sku.trim();
  const title = values.title.trim();
  const brand = values.brand.trim();
  const category = values.category.trim();
  const color = values.color.trim();
  const size = values.size.trim();
  const oeNumbers = parseOeNumbers(values.oe_numbers);
  const fitment = values.fitment.trim();
  const specs = [
    ["Brand", brand],
    ["Category", category],
    ...(color ? [["Color", color] as [string, string]] : []),
    ...(size ? [["Size", size] as [string, string]] : []),
    ["Part number", sku],
    ...(oeNumbers.length ? [["OE / cross-ref", oeNumbers.join(", ")] as [string, string]] : []),
    ...(fitment ? [["Fitment", fitment] as [string, string]] : []),
    ...extra,
  ].map(([label, value]) => ({ label, value }));

  const stock = Object.fromEntries(
    STOCK_LOCATIONS.map((location) => [location, Number(values[STOCK_COLUMNS[location]] || 0)]),
  ) as Record<StockLocation, number>;

  return {
    sku,
    title,
    brand,
    category,
    color,
    size,
    oeNumbers,
    description: values.description.trim() || `${title} from ${brand}.`,
    howTo: values.how_to.trim() || defaultHowTo(category),
    specs,
    images: parseImageList(values.images),
    stock,
  };
}

export function parseProductCsv(text: string): ParsedCatalogue {
  const issues: ImportIssue[] = [];
  const parsed = parseCsv(text);
  if (parsed.error) return { products: [], issues: [{ row: 1, message: parsed.error }] };
  if (!parsed.rows.length) return { products: [], issues: [{ row: 1, message: "The CSV file is empty." }] };

  const header = parsed.rows[0].map((value) => value.trim().toLowerCase());
  const indexes = new Map<ImportColumnKey, number>();
  for (const column of IMPORT_COLUMNS) {
    const index = header.indexOf(column.label);
    if (index >= 0) indexes.set(column.key, index);
    else if (column.required) issues.push({ row: 1, message: `Missing required column: ${column.label}` });
  }
  if (issues.length) return { products: [], issues };

  const products: Product[] = [];
  const seen = new Map<string, number>();

  for (let index = 1; index < parsed.rows.length; index += 1) {
    const rowNumber = index + 1;
    const raw = parsed.rows[index];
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

    for (const location of STOCK_LOCATIONS) {
      const column = STOCK_COLUMNS[location];
      values[column] = String(parseStock(values[column], column, rowNumber, rowIssues));
    }

    const extra = parseExtraSpecs(values.specs, rowNumber, rowIssues);
    const badImages = invalidImageRefs(values.images);
    if (badImages.length) {
      rowIssues.push({ row: rowNumber, message: `images must be https URLs, site paths, or image file names. Problem value: ${badImages[0]}` });
    }
    if (rowIssues.length) {
      issues.push(...rowIssues);
      continue;
    }
    products.push(buildImportedProduct(values, extra));
  }

  if (!products.length && !issues.length) {
    issues.push({ row: 1, message: "The CSV file has a header row but no product rows." });
  }

  return { products, issues };
}
