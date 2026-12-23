export const ROLES = ["admin", "manager", "staff"] as const;
export type Role = (typeof ROLES)[number];

export const BRANCHES = [
  "Highgate",
  "Kingswinford",
  "Smethwick",
  "Halesowen",
] as const;

export const STOCK_LOCATIONS = [...BRANCHES, "Supplier", "Bulk"] as const;
export const ACCOUNT_BRANCHES = [...BRANCHES, "Support"] as const;

export type StockLocation = (typeof STOCK_LOCATIONS)[number];
export type AccountBranch = (typeof ACCOUNT_BRANCHES)[number];

export type User = {
  id: string;
  name: string;
  username: string;
  passwordHash: string;
  role: Role;
  branch: AccountBranch;
  enabled: boolean;
  lastSignIn: string | null;
  createdAt: string;
};

export type Spec = { label: string; value: string };

export type Product = {
  sku: string;
  title: string;
  brand: string;
  category: string;
  subCategory: string;
  color: string;
  size: string;
  oeNumbers: string[];
  description: string;
  howTo: string;
  specs: Spec[];
  images: string[];
  stock: Record<StockLocation, number>;
};

export type PublicUser = Omit<User, "passwordHash">;
