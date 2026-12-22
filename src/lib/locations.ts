const BRANCHES = ["Highgate", "Kingswinford", "Smethwick", "Halesowen"];

export function availabilityOrder(branch: string) {
  const first = BRANCHES.includes(branch) ? branch : "Highgate";
  return [first, ...BRANCHES.filter((item) => item !== first), "Supplier", "Bulk"];
}

export function locationLabel(location: string) {
  return location === "Bulk" ? "Bulk / warehouse" : location;
}

export function stockLocationOrder() {
  return ["Halesowen", "Highgate", "Smethwick", "Kingswinford", "Bulk", "Supplier"];
}

export function stockDot(location: string, qty: number) {
  if (qty <= 0) return "bg-[#c4314b]";
  if (location === "Supplier") return "bg-[#f2c811]";
  return "bg-[#0e700e]";
}
