import { createHmac, timingSafeEqual } from "node:crypto";
import { isValidDay } from "./dates.ts";
import type { Day } from "./types.ts";

/** A one-tap email link: log a minimum for day `d`. `n` is a single-use nonce, `e` the expiry (epoch ms). */
export type LinkPayload = { a: "log_min"; d: Day; n: string; e: number };

export type LinkCheck = { ok: true; payload: LinkPayload } | { ok: false; reason: "bad" | "expired" };

function mac(body: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(body).digest();
}

export function signLink(payload: LinkPayload, secret: string): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${mac(body, secret).toString("base64url")}`;
}

export function verifyLink(token: string, secret: string, nowMs: number): LinkCheck {
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return { ok: false, reason: "bad" };
  const [body, sig] = parts;
  const expected = mac(body, secret);
  const given = Buffer.from(sig, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return { ok: false, reason: "bad" };

  let p: unknown;
  try {
    p = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return { ok: false, reason: "bad" };
  }
  const x = p as Partial<LinkPayload>;
  if (x?.a !== "log_min" || typeof x.d !== "string" || !isValidDay(x.d) || typeof x.n !== "string" || typeof x.e !== "number") {
    return { ok: false, reason: "bad" };
  }
  if (nowMs >= x.e) return { ok: false, reason: "expired" };
  return { ok: true, payload: { a: x.a, d: x.d, n: x.n, e: x.e } };
}
