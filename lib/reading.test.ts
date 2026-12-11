import { describe, expect, it } from "vitest";
import { parseId, readingHeaders, readingPreflight } from "./reading.ts";

const req = (origin?: string) => new Request("https://prep.jamesbrady.dev/api/reading", origin ? { headers: { Origin: origin } } : {});

describe("parseId", () => {
  it("accepts positive whole numbers that fit an int column", () => {
    expect(parseId("1")).toBe(1);
    expect(parseId("2147483647")).toBe(2147483647);
  });

  it("refuses anything else", () => {
    for (const raw of ["0", "-1", "01", "1.5", "1e3", "abc", "", "2147483648", "99999999999"]) expect(parseId(raw)).toBeNull();
  });
});

describe("readingHeaders", () => {
  it("echoes an allowed origin with credentials, and is never cached", () => {
    const h = readingHeaders(req("https://jamesbrady.dev"));
    expect(h.get("Access-Control-Allow-Origin")).toBe("https://jamesbrady.dev");
    expect(h.get("Access-Control-Allow-Credentials")).toBe("true");
    expect(h.get("Vary")).toBe("Origin");
    expect(h.get("Cache-Control")).toBe("private, no-store");
  });

  it("grants nothing to other origins or to requests without one", () => {
    for (const r of [req("https://evil.com"), req()]) {
      const h = readingHeaders(r);
      expect(h.get("Access-Control-Allow-Origin")).toBeNull();
      expect(h.get("Access-Control-Allow-Credentials")).toBeNull();
      expect(h.get("Cache-Control")).toBe("private, no-store");
    }
  });

  it("answers preflights with the allowed methods", () => {
    const res = readingPreflight(req("http://site.localhost:3000"), "POST");
    expect(res.status).toBe(204);
    expect(res.headers.get("Access-Control-Allow-Methods")).toBe("POST, OPTIONS");
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("http://site.localhost:3000");
  });
});
