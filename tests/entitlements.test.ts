import { describe, it, expect } from "vitest";
import { hashCode, mintEntitlementToken } from "@/lib/entitlements/token";
import { verifyToken, TOKEN_TTL_MS } from "@/lib/access/token";

const SECRET = "test-secret-abc";

describe("hashCode", () => {
  it("is deterministic for the same secret + code", async () => {
    const a = await hashCode(SECRET, "CODE-123");
    const b = await hashCode(SECRET, "CODE-123");
    expect(a).toBe(b);
  });

  it("ignores surrounding whitespace (matches the trimmed code we check)", async () => {
    expect(await hashCode(SECRET, "  CODE-123 ")).toBe(await hashCode(SECRET, "CODE-123"));
  });

  it("differs across codes and across secrets", async () => {
    expect(await hashCode(SECRET, "A")).not.toBe(await hashCode(SECRET, "B"));
    expect(await hashCode(SECRET, "A")).not.toBe(await hashCode("other", "A"));
  });

  it("is not the raw code (non-reversible storage)", async () => {
    expect(await hashCode(SECRET, "CODE-123")).not.toContain("CODE-123");
  });
});

describe("mintEntitlementToken", () => {
  it("mints a token that verifies and carries the plan", async () => {
    const now = new Date("2026-06-14T00:00:00Z");
    const token = await mintEntitlementToken(SECRET, { plan: "lifetime" }, now);
    const result = await verifyToken(SECRET, token, now);
    expect(result.valid).toBe(true);
    expect(result.payload?.plan).toBe("lifetime");
  });

  it("expires after the token TTL", async () => {
    const now = new Date("2026-06-14T00:00:00Z");
    const token = await mintEntitlementToken(SECRET, { plan: "pass", entExp: "2026-07-01" }, now);
    const later = new Date(now.getTime() + TOKEN_TTL_MS + 1000);
    expect((await verifyToken(SECRET, token, later)).valid).toBe(false);
  });

  it("fails verification under a different secret", async () => {
    const now = new Date("2026-06-14T00:00:00Z");
    const token = await mintEntitlementToken(SECRET, { plan: "lifetime" }, now);
    expect((await verifyToken("wrong", token, now)).valid).toBe(false);
  });
});
