import { existsSync, statSync } from "fs";
import { dataFile, readJsonFile, writeJsonFile } from "./data-file";
import type { Product, StockLocation } from "./types";
import { STOCK_LOCATIONS } from "./types";

type Seed = {
  sku: string;
  title: string;
  brand: string;
  category: string;
  color: string;
  size: string;
  oe: string[];
  qty: number[];
  extra?: [string, string][];
  note: string;
};

const HOW_TO: Record<string, string> = {
  "Body Parts": "Confirm the side and the fixing points against the vehicle before it leaves the shelf. Offer a supplier order when the branch count is zero rather than a same-day promise.",
  Interior: "Check the colour and the vehicle row in the title before picking. Mats and covers are easy to confuse across model years.",
  Exterior: "Match the part to the door or corner named in the title. Protect the paint if the part is handed left or right.",
  Lighting: "Match the bulb cap or the lamp side before handing it over. LED and halogen versions of the same lamp are not interchangeable.",
  Fluids: "Confirm the grade and the pack size on the label. Do not mix grades to make up a quantity.",
  Electrical: "Read the voltage and the connector in the specs. Cross-check the OE number when the customer has brought a sample.",
};

function stock(qty: number[]): Record<StockLocation, number> {
  return Object.fromEntries(STOCK_LOCATIONS.map((location, index) => [location, qty[index] ?? 0])) as Record<StockLocation, number>;
}

function build(seed: Seed): Product {
  const specs = [
    ["Brand", seed.brand],
    ["Category", seed.category],
    ...(seed.color ? [["Color", seed.color] as [string, string]] : []),
    ...(seed.size ? [["Size", seed.size] as [string, string]] : []),
    ["Part number", seed.sku],
    ...(seed.oe.length ? [["OE / cross-ref", seed.oe.join(", ")] as [string, string]] : []),
    ...(seed.extra ?? []),
  ].map(([label, value]) => ({ label, value }));

  return {
    sku: seed.sku,
    title: seed.title,
    brand: seed.brand,
    category: seed.category,
    color: seed.color,
    size: seed.size,
    oeNumbers: seed.oe,
    description: `${seed.title} from ${seed.brand}. ${seed.note} Stock is held at Highgate, Kingswinford, Smethwick and Halesowen, with further quantity in the bulk warehouse and on supplier order.`,
    howTo: HOW_TO[seed.category] ?? HOW_TO["Body Parts"],
    specs,
    images: [],
    stock: stock(seed.qty),
  };
}

const SEEDS: Seed[] = [
  { sku: "SW-MAT-BLK", title: "Streetwise Rubber Floor Mat Set", brand: "Streetwise", category: "Interior", color: "Black", size: "Full set", oe: ["5Q1061500"], qty: [4, 2, 1, 3, 6, 12], note: "Heavy-duty trays for front and rear footwells.", extra: [["Fitment", "Universal car set"], ["Material", "Rubber"]] },
  { sku: "SW-MAT-GRY", title: "Streetwise Carpet Mat Set", brand: "Streetwise", category: "Interior", color: "Grey", size: "Full set", oe: ["5Q1061550"], qty: [2, 0, 3, 1, 4, 8], note: "Heel-pad carpet mats with a non-slip backing.", extra: [["Fitment", "Universal car set"], ["Material", "Carpet"]] },
  { sku: "SW-SEAT-BLK", title: "Streetwise Seat Cover Pair", brand: "Streetwise", category: "Interior", color: "Black", size: "Pair", oe: ["SW-SC-01"], qty: [3, 1, 0, 2, 5, 10], note: "Washable front seat covers for workshop and retail customers.", extra: [["Fitment", "Front seats"]] },
  { sku: "SW-SEAT-BLU", title: "Streetwise Seat Cover Pair", brand: "Streetwise", category: "Interior", color: "Blue", size: "Pair", oe: ["SW-SC-02"], qty: [1, 2, 2, 0, 3, 6], note: "Blue front seat covers, same pattern as the black pair.", extra: [["Fitment", "Front seats"]] },
  { sku: "SW-BOOT-STD", title: "Streetwise Boot Liner", brand: "Streetwise", category: "Interior", color: "Black", size: "Standard", oe: ["SW-BL-10"], qty: [2, 2, 1, 1, 4, 7], note: "Raised-edge boot liner that keeps spills off the carpet.", extra: [["Fitment", "Hatch and estate"]] },
  { sku: "SW-BOOT-LRG", title: "Streetwise Boot Liner", brand: "Streetwise", category: "Interior", color: "Black", size: "Large", oe: ["SW-BL-20"], qty: [0, 1, 2, 1, 2, 5], note: "Large liner for estates and small vans.", extra: [["Fitment", "Estate and small van"]] },
  { sku: "SW-WHL-TRAY", title: "Streetwise Wheel Tray", brand: "Streetwise", category: "Interior", color: "Black", size: "Standard", oe: ["SW-WT-1"], qty: [5, 1, 1, 2, 0, 4], note: "Folding tray for a dirty spare or a wet wheel.", extra: [["Material", "Heavy plastic"]] },
  { sku: "SW-MUD-BLK", title: "Streetwise Mud Flap Set", brand: "Streetwise", category: "Exterior", color: "Black", size: "Set of 4", oe: ["SW-MF-4"], qty: [3, 3, 2, 2, 8, 14], note: "Front and rear mud flaps with universal brackets.", extra: [["Fitment", "Universal"]] },
  { sku: "SW-BUG-DEF", title: "Streetwise Bonnet Deflector", brand: "Streetwise", category: "Exterior", color: "Smoke", size: "Standard", oe: ["SW-BD-1"], qty: [1, 0, 1, 2, 3, 6], note: "Smoke bonnet guard that mounts on the leading edge.", extra: [["Finish", "Smoke acrylic"]] },
  { sku: "SW-WIN-VIS", title: "Streetwise Window Visors", brand: "Streetwise", category: "Exterior", color: "Smoke", size: "Pair", oe: ["SW-WV-2"], qty: [2, 2, 0, 1, 4, 9], note: "In-channel wind deflectors for the front doors.", extra: [["Fitment", "Front doors"]] },
  { sku: "SW-ROOF-120", title: "Streetwise Roof Bar Set", brand: "Streetwise", category: "Exterior", color: "Silver", size: "120 cm", oe: ["SW-RB-120"], qty: [1, 1, 1, 0, 2, 4], note: "Aluminium bars for vehicles with a flush roof rail.", extra: [["Length", "120 cm"], ["Load", "75 kg"]] },
  { sku: "SW-ROOF-135", title: "Streetwise Roof Bar Set", brand: "Streetwise", category: "Exterior", color: "Silver", size: "135 cm", oe: ["SW-RB-135"], qty: [0, 2, 1, 1, 2, 3], note: "Longer aluminium bars for wider roofs.", extra: [["Length", "135 cm"], ["Load", "75 kg"]] },
  { sku: "SW-TOW-7", title: "Streetwise Towball Cover", brand: "Streetwise", category: "Exterior", color: "Black", size: "Standard", oe: ["SW-TC-7"], qty: [6, 2, 3, 4, 5, 11], note: "Soft cover for a swan-neck or flange towball.", extra: [["Fitment", "50 mm towball"]] },
  { sku: "SW-BUMP-FR", title: "Streetwise Bumper Corner", brand: "Streetwise", category: "Body Parts", color: "Black", size: "Front", oe: ["SW-BC-F"], qty: [1, 0, 1, 1, 2, 3], note: "Unpainted front bumper corner for light commercial trims.", extra: [["Position", "Front"], ["Finish", "Textured black"]] },
  { sku: "SW-BUMP-RR", title: "Streetwise Bumper Corner", brand: "Streetwise", category: "Body Parts", color: "Black", size: "Rear", oe: ["SW-BC-R"], qty: [1, 1, 0, 1, 2, 2], note: "Unpainted rear bumper corner, textured black.", extra: [["Position", "Rear"], ["Finish", "Textured black"]] },
  { sku: "SW-ARCH-L", title: "Streetwise Wheel Arch Moulding", brand: "Streetwise", category: "Body Parts", color: "Black", size: "Left", oe: ["SW-WA-L"], qty: [2, 1, 1, 0, 3, 5], note: "Left-hand arch moulding, rivet-on.", extra: [["Side", "Left"]] },
  { sku: "SW-ARCH-R", title: "Streetwise Wheel Arch Moulding", brand: "Streetwise", category: "Body Parts", color: "Black", size: "Right", oe: ["SW-WA-R"], qty: [2, 1, 0, 1, 3, 5], note: "Right-hand arch moulding, rivet-on.", extra: [["Side", "Right"]] },
  { sku: "SW-SILL-KIT", title: "Streetwise Sill Protector Kit", brand: "Streetwise", category: "Body Parts", color: "Clear", size: "Pair", oe: ["SW-SP-2"], qty: [3, 2, 2, 1, 4, 6], note: "Clear film kit for both door sills.", extra: [["Finish", "Clear film"]] },

  { sku: "HL-700LED", title: "Hella LED Headlamp Unit", brand: "Hella", category: "Lighting", color: "Clear", size: "Standard", oe: ["1EL010123-001", "HL700"], qty: [2, 1, 0, 1, 3, 6], note: "Full LED headlamp with a clear lens and daytime running light.", extra: [["Voltage", "12 V"], ["Side", "Universal housing"]] },
  { sku: "HL-220DRL", title: "Hella Daytime Running Light", brand: "Hella", category: "Lighting", color: "Clear", size: "Pair", oe: ["2PT980880-801"], qty: [3, 2, 2, 1, 4, 8], note: "Surface-mount LED daytime running lamps.", extra: [["Voltage", "12 V"], ["Approval", "ECE"]] },
  { sku: "HL-H4-HAL", title: "Hella H4 Halogen Bulb", brand: "Hella", category: "Lighting", color: "Clear", size: "Pair", oe: ["8GJ002525-131"], qty: [8, 4, 5, 6, 10, 20], note: "Standard H4 halogen pair for dipped and main beam.", extra: [["Cap", "P43t"], ["Wattage", "60/55 W"]] },
  { sku: "HL-H7-HAL", title: "Hella H7 Halogen Bulb", brand: "Hella", category: "Lighting", color: "Clear", size: "Single", oe: ["8GH007157-121"], qty: [6, 3, 4, 2, 12, 18], note: "Single H7 halogen bulb, 55 W.", extra: [["Cap", "PX26d"], ["Wattage", "55 W"]] },
  { sku: "HL-H7-LED", title: "Hella H7 LED Bulb", brand: "Hella", category: "Lighting", color: "White", size: "Pair", oe: ["8GH178560-751"], qty: [1, 1, 2, 0, 4, 5], note: "LED replacement for an H7 halogen dip beam.", extra: [["Cap", "PX26d"], ["Colour temperature", "6500 K"]] },
  { sku: "HL-FOG-L", title: "Hella Fog Lamp", brand: "Hella", category: "Lighting", color: "Clear", size: "Left", oe: ["1NA354659-021"], qty: [1, 0, 1, 1, 2, 4], note: "Left fog lamp with a clear lens.", extra: [["Side", "Left"], ["Bulb", "H11"]] },
  { sku: "HL-FOG-R", title: "Hella Fog Lamp", brand: "Hella", category: "Lighting", color: "Clear", size: "Right", oe: ["1NA354660-021"], qty: [1, 1, 0, 1, 2, 4], note: "Right fog lamp with a clear lens.", extra: [["Side", "Right"], ["Bulb", "H11"]] },
  { sku: "HL-IND-AMB", title: "Hella Indicator Lamp", brand: "Hella", category: "Lighting", color: "Amber", size: "Standard", oe: ["2BA008221-001"], qty: [4, 2, 3, 2, 6, 9], note: "Amber side indicator for wing mounting.", extra: [["Colour", "Amber"], ["Voltage", "12 V"]] },
  { sku: "HL-REAR-LED", title: "Hella Rear LED Lamp", brand: "Hella", category: "Lighting", color: "Red", size: "Standard", oe: ["2VA012071-011"], qty: [2, 1, 1, 2, 3, 5], note: "Rear combination lamp with stop, tail and indicator.", extra: [["Voltage", "12 V"], ["Function", "Stop / tail / indicator"]] },
  { sku: "HL-WORK-RND", title: "Hella Round Work Lamp", brand: "Hella", category: "Lighting", color: "Clear", size: "Large", oe: ["1GA996188-011"], qty: [0, 2, 1, 1, 5, 7], note: "Round LED work lamp for vans and trailers.", extra: [["Voltage", "12/24 V"], ["Lumens", "1000"]] },
  { sku: "HL-INT-SW", title: "Hella Interior Switch Lamp", brand: "Hella", category: "Interior", color: "White", size: "Small", oe: ["2JA001144-001"], qty: [5, 3, 2, 4, 6, 8], note: "Courtesy lamp with an integral door switch.", extra: [["Voltage", "12 V"]] },

  { sku: "EL-ALT-90", title: "ELTA Alternator", brand: "ELTA", category: "Electrical", color: "", size: "90 A", oe: ["8EL012580-151", "0124325024"], qty: [1, 0, 1, 1, 2, 3], note: "Remanufactured 90 amp alternator with a pulley supplied.", extra: [["Output", "90 A"], ["Voltage", "12 V"]] },
  { sku: "EL-ALT-120", title: "ELTA Alternator", brand: "ELTA", category: "Electrical", color: "", size: "120 A", oe: ["8EL012581-151"], qty: [0, 1, 0, 1, 2, 2], note: "120 amp alternator for higher electrical load.", extra: [["Output", "120 A"], ["Voltage", "12 V"]] },
  { sku: "EL-STR-12", title: "ELTA Starter Motor", brand: "ELTA", category: "Electrical", color: "", size: "1.4 kW", oe: ["8EA012527-351"], qty: [1, 1, 1, 0, 2, 4], note: "12 volt starter motor, 9-tooth pinion.", extra: [["Power", "1.4 kW"], ["Teeth", "9"]] },
  { sku: "EL-COIL-P", title: "ELTA Ignition Coil", brand: "ELTA", category: "Electrical", color: "", size: "Pencil", oe: ["EL-IC-90"], qty: [4, 2, 3, 2, 6, 10], note: "Pencil coil for coil-on-plug engines.", extra: [["Type", "Coil on plug"]] },
  { sku: "EL-REG-12", title: "ELTA Voltage Regulator", brand: "ELTA", category: "Electrical", color: "", size: "12 V", oe: ["EL-VR-12"], qty: [2, 1, 2, 1, 4, 6], note: "Regulator for the matching ELTA alternator range.", extra: [["Voltage", "12 V"]] },
  { sku: "EL-WIP-M", title: "ELTA Wiper Motor", brand: "ELTA", category: "Electrical", color: "", size: "Front", oe: ["EL-WM-F"], qty: [1, 0, 1, 1, 2, 3], note: "Front wiper motor, two-speed with park.", extra: [["Position", "Front windscreen"]] },
  { sku: "EL-FAN-30", title: "ELTA Radiator Fan Motor", brand: "ELTA", category: "Electrical", color: "", size: "300 mm", oe: ["EL-FM-300"], qty: [1, 1, 0, 1, 2, 2], note: "Single-speed radiator fan motor.", extra: [["Diameter", "300 mm"]] },
  { sku: "EL-HORN-12", title: "ELTA Disc Horn", brand: "ELTA", category: "Electrical", color: "Black", size: "Pair", oe: ["EL-HN-2"], qty: [3, 2, 2, 1, 5, 8], note: "Twin disc horns, high and low note.", extra: [["Voltage", "12 V"]] },
  { sku: "EL-REL-40", title: "ELTA Relay", brand: "ELTA", category: "Electrical", color: "", size: "40 A", oe: ["EL-RY-40"], qty: [10, 6, 8, 7, 12, 20], note: "Standard 4-pin 40 amp relay.", extra: [["Pins", "4"], ["Rating", "40 A"]] },

  { sku: "SH-HX-5W30", title: "Shell Helix Ultra 5W-30", brand: "Shell", category: "Fluids", color: "Amber", size: "5 L", oe: ["550046304"], qty: [6, 4, 5, 3, 8, 16], note: "Fully synthetic engine oil for petrol and diesel engines that call for 5W-30.", extra: [["Grade", "5W-30"], ["Spec", "API SP"]] },
  { sku: "SH-HX-5W40", title: "Shell Helix Ultra 5W-40", brand: "Shell", category: "Fluids", color: "Amber", size: "5 L", oe: ["550046367"], qty: [4, 3, 2, 4, 6, 12], note: "Fully synthetic 5W-40 for engines that specify a thicker hot grade.", extra: [["Grade", "5W-40"], ["Spec", "API SP"]] },
  { sku: "SH-HX-1L", title: "Shell Helix HX7 10W-40", brand: "Shell", category: "Fluids", color: "Amber", size: "1 L", oe: ["550046359"], qty: [8, 5, 6, 4, 10, 18], note: "One-litre top-up bottle of semi-synthetic 10W-40.", extra: [["Grade", "10W-40"], ["Pack", "1 litre"]] },
  { sku: "SH-SP-DOT4", title: "Shell Brake Fluid DOT 4", brand: "Shell", category: "Fluids", color: "Amber", size: "500 ml", oe: ["SH-BF-500"], qty: [5, 3, 4, 2, 6, 10], note: "DOT 4 brake and clutch fluid.", extra: [["Spec", "DOT 4"], ["Pack", "500 ml"]] },
  { sku: "SH-ATF-1", title: "Shell Spirax ATF", brand: "Shell", category: "Fluids", color: "Red", size: "1 L", oe: ["550046246"], qty: [2, 1, 2, 1, 4, 7], note: "Automatic transmission fluid for units that specify a Dexron-type ATF.", extra: [["Type", "ATF"], ["Pack", "1 litre"]] },
  { sku: "SH-COOL-G", title: "Shell Coolant Concentrate", brand: "Shell", category: "Fluids", color: "Green", size: "1 L", oe: ["SH-CL-G1"], qty: [3, 2, 1, 2, 5, 9], note: "Concentrated coolant. Mix with water to the vehicle specification.", extra: [["Colour", "Green"], ["Mix", "Concentrate"]] },
  { sku: "SH-COOL-R", title: "Shell Coolant Concentrate", brand: "Shell", category: "Fluids", color: "Red", size: "1 L", oe: ["SH-CL-R1"], qty: [2, 2, 2, 1, 4, 8], note: "Red OAT concentrate. Do not mix with the green coolant.", extra: [["Colour", "Red"], ["Mix", "Concentrate"]] },
  { sku: "SH-WASH-5", title: "Shell Screenwash", brand: "Shell", category: "Fluids", color: "Blue", size: "5 L", oe: ["SH-SW-5"], qty: [7, 4, 5, 6, 4, 12], note: "Ready-mixed winter screenwash, rated to -5°C.", extra: [["Rating", "-5°C"], ["Pack", "5 litre"]] },

  { sku: "SW-WIP-22", title: "Streetwise Wiper Blade", brand: "Streetwise", category: "Exterior", color: "Black", size: "22 in", oe: ["SW-WB-22"], qty: [6, 3, 4, 5, 8, 15], note: "Flat wiper blade, 22 inch, with the common hook adaptor.", extra: [["Length", "550 mm"], ["Adaptor", "Hook"]] },
  { sku: "SW-WIP-18", title: "Streetwise Wiper Blade", brand: "Streetwise", category: "Exterior", color: "Black", size: "18 in", oe: ["SW-WB-18"], qty: [5, 2, 3, 4, 7, 12], note: "Flat wiper blade, 18 inch.", extra: [["Length", "450 mm"], ["Adaptor", "Hook"]] },
  { sku: "SW-MIR-L", title: "Streetwise Mirror Glass", brand: "Streetwise", category: "Body Parts", color: "Clear", size: "Left", oe: ["SW-MG-L"], qty: [1, 1, 0, 1, 2, 3], note: "Left door mirror glass, convex, clip-in.", extra: [["Side", "Left"], ["Type", "Convex"]] },
  { sku: "SW-MIR-R", title: "Streetwise Mirror Glass", brand: "Streetwise", category: "Body Parts", color: "Clear", size: "Right", oe: ["SW-MG-R"], qty: [1, 0, 1, 1, 2, 3], note: "Right door mirror glass, convex, clip-in.", extra: [["Side", "Right"], ["Type", "Convex"]] },
  { sku: "HL-NUM-LED", title: "Hella Number Plate Lamp", brand: "Hella", category: "Lighting", color: "Clear", size: "Pair", oe: ["2KA010278-021"], qty: [4, 2, 3, 2, 5, 9], note: "LED number plate lamps supplied as a pair.", extra: [["Voltage", "12 V"]] },
  { sku: "EL-PAD-SEN", title: "ELTA Brake Pad Wear Sensor", brand: "ELTA", category: "Electrical", color: "", size: "Front", oe: ["EL-BS-F"], qty: [3, 1, 2, 2, 4, 6], note: "Front axle wear sensor with a two-pin plug.", extra: [["Axle", "Front"]] },
];

export const SEED_PRODUCTS: Product[] = SEEDS.map(build);

const file = dataFile("products.json");
let memory: Product[] | null = null;
let loadedAt = 0;

function fileStamp() {
  return existsSync(file) ? statSync(file).mtimeMs : 0;
}

export function defaultHowTo(category: string) {
  return HOW_TO[category] ?? HOW_TO["Body Parts"];
}

export function listProducts(): Product[] {
  const stamp = fileStamp();
  if (!memory || stamp !== loadedAt) {
    const stored = readJsonFile<Product[]>(file);
    if (Array.isArray(stored)) {
      memory = stored.map((product) => ({ ...product, images: Array.isArray(product.images) ? product.images : [] }));
    } else {
      memory = SEED_PRODUCTS;
      writeJsonFile(file, memory);
    }
    loadedAt = fileStamp();
  }
  return memory;
}

export function saveProducts(products: Product[]) {
  memory = products;
  writeJsonFile(file, products);
  loadedAt = fileStamp();
}

export function getProduct(sku: string) {
  const key = decodeURIComponent(sku).toLowerCase();
  return listProducts().find((product) => product.sku.toLowerCase() === key) ?? null;
}

export function catalogueTokens() {
  const tokens = new Set<string>();
  for (const product of listProducts()) {
    const blob = [product.title, product.brand, product.category, product.sku, product.color, product.size, ...product.oeNumbers].join(" ");
    for (const token of blob.toLowerCase().split(/[^a-z0-9]+/)) {
      if (token.length > 2) tokens.add(token);
    }
  }
  return [...tokens];
}
