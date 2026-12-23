import { createHmac, timingSafeEqual } from "crypto";
import type { Role } from "./types";

const SECRET = process.env["AUTH_SECRET"] || "ast-local-dev-secret";
const WEEK = 7 * 24 * 60 * 60 * 1000;

export type SessionPayload = {
  uid: string;
  role: Role;
  exp: number;
};

export function sealSession(uid: string, role: Role) {
  const payload: SessionPayload = { uid, role, exp: Date.now() + WEEK };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", SECRET).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function openSession(token: string | undefined | null): SessionPayload | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = createHmac("sha256", SECRET).update(body).digest("base64url");
  const actualBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionPayload;
    if (!payload.uid || !payload.role || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}
