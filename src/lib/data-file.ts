import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import os from "os";
import path from "path";

export function dataFile(name: string) {
  const root = process.env.VERCEL ? path.join(os.tmpdir(), "ast-data") : path.join(process.cwd(), "data");
  return path.join(root, name);
}

export function readJsonFile<T>(file: string): T | null {
  if (!existsSync(file)) return null;
  return JSON.parse(readFileSync(file, "utf8")) as T;
}

export function writeJsonFile(file: string, value: unknown) {
  try {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(value, null, 2));
  } catch {
    // Vercel and other read-only hosts keep the in-memory copy for this instance.
  }
}
