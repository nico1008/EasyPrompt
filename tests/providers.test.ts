import { describe, it, expect, vi, afterEach } from "vitest";
import { getProvider, DEFAULT_PROVIDER } from "@/lib/providers";
import { telegramProvider } from "@/lib/providers/telegram";
import { cryptoProvider } from "@/lib/providers/crypto";
import type { Env } from "@/lib/providers/types";
import { signCode } from "@/lib/access/code";

const SECRET = "test-secret";
const NOW = new Date("2026-06-12T00:00:00.000Z");
const future = (d: number) => new Date(NOW.getTime() + d * 86_400_000).toISOString();

describe("getProvider registry", () => {
  it("defaults to telegram and resolves named rails", () => {
    expect(getProvider()).toBe(telegramProvider);
    expect(getProvider(DEFAULT_PROVIDER)).toBe(telegramProvider);
    expect(getProvider("crypto")).toBe(cryptoProvider);
    expect(getProvider("TELEGRAM")).toBe(telegramProvider); // case-insensitive
  });

  it("falls back to the default for unknown names", () => {
    expect(getProvider("does-not-exist")).toBe(telegramProvider);
  });
});

describe("telegram provider (offline HMAC)", () => {
  const env: Env = { ACCESS_SIGNING_SECRET: SECRET };

  it("maps a valid code to a valid entitlement", async () => {
    const code = await signCode(SECRET, { plan: "lifetime", id: "x" });
    const r = await telegramProvider.check(code, env, NOW);
    expect(r).toMatchObject({ valid: true, plan: "lifetime" });
  });

  it("maps a bad code to invalid with a reason", async () => {
    const r = await telegramProvider.check("garbage", env, NOW);
    expect(r.valid).toBe(false);
    expect(r.reason).toBe("malformed");
  });

  it("surfaces no-secret when the env secret is missing", async () => {
    const r = await telegramProvider.check("a.b", {}, NOW);
    expect(r).toMatchObject({ valid: false, reason: "no-secret" });
  });
});

describe("crypto provider (hosted processor status mapping)", () => {
  const env: Env = { CRYPTO_API_URL: "https://api.example/payments", CRYPTO_API_KEY: "k" };

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function mockFetch(status: number, body: unknown) {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: status >= 200 && status < 300,
        status,
        json: async () => body,
      })) as unknown as typeof fetch
    );
  }

  it("maps a paid status to a valid entitlement (with plan + expiry)", async () => {
    mockFetch(200, { status: "finished", plan: "pass", expires_at: future(30) });
    const r = await cryptoProvider.check("order-1", env, NOW);
    expect(r).toMatchObject({ valid: true, plan: "pass", exp: future(30) });
  });

  it("defaults the plan to subscription when the processor omits it", async () => {
    mockFetch(200, { payment_status: "confirmed" });
    const r = await cryptoProvider.check("order-2", env, NOW);
    expect(r).toMatchObject({ valid: true, plan: "subscription" });
  });

  it("maps pending statuses to invalid reason:pending", async () => {
    mockFetch(200, { status: "waiting" });
    expect(await cryptoProvider.check("o", env, NOW)).toMatchObject({
      valid: false,
      reason: "pending",
    });
  });

  it("maps expired and failed statuses", async () => {
    mockFetch(200, { status: "expired" });
    expect((await cryptoProvider.check("o", env, NOW)).reason).toBe("expired");
    mockFetch(200, { status: "failed" });
    expect((await cryptoProvider.check("o", env, NOW)).reason).toBe("failed");
  });

  it("treats unknown statuses as pending (never accidentally valid)", async () => {
    mockFetch(200, { status: "some-new-status" });
    expect(await cryptoProvider.check("o", env, NOW)).toMatchObject({
      valid: false,
      reason: "pending",
    });
  });

  it("maps 404 to not-found and other errors to upstream-error", async () => {
    mockFetch(404, {});
    expect((await cryptoProvider.check("o", env, NOW)).reason).toBe("not-found");
    mockFetch(500, {});
    expect((await cryptoProvider.check("o", env, NOW)).reason).toBe("upstream-error");
  });

  it("reports not-configured when the API url/key are missing", async () => {
    const r = await cryptoProvider.check("o", {}, NOW);
    expect(r).toMatchObject({ valid: false, reason: "not-configured" });
  });
});
