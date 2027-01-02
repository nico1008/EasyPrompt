import { describe, it, expect } from "vitest";
import {
  signCode,
  verifyCode,
  hmacSign,
  type CodePayload,
} from "@/lib/access/code";
import { signToken, verifyToken, TOKEN_TTL_MS } from "@/lib/access/token";
import {
  b64urlEncode,
  b64urlDecode,
  b64urlDecodeToString,
  timingSafeEqual,
  utf8Bytes,
} from "@/lib/access/codec";

const SECRET = "test-secret-do-not-use-in-prod";
const NOW = new Date("2026-06-12T00:00:00.000Z");
const future = (days: number) =>
  new Date(NOW.getTime() + days * 86_400_000).toISOString();
const past = (days: number) =>
  new Date(NOW.getTime() - days * 86_400_000).toISOString();

describe("codec", () => {
  it("base64url round-trips bytes and unicode strings without padding", () => {
    expect(b64urlEncode("hello")).not.toMatch(/[+/=]/);
    expect(b64urlDecodeToString(b64urlEncode("héllo · 世界"))).toBe("héllo · 世界");
    const bytes = new Uint8Array([0, 1, 2, 250, 255]);
    expect(Array.from(b64urlDecode(b64urlEncode(bytes)))).toEqual(Array.from(bytes));
  });

  it("timingSafeEqual compares content, not reference; length mismatch is false", () => {
    expect(timingSafeEqual(utf8Bytes("abc"), utf8Bytes("abc"))).toBe(true);
    expect(timingSafeEqual(utf8Bytes("abc"), utf8Bytes("abd"))).toBe(false);
    expect(timingSafeEqual(utf8Bytes("abc"), utf8Bytes("abcd"))).toBe(false);
  });
});

describe("verifyCode", () => {
  it("a minted lifetime code verifies valid", async () => {
    const code = await signCode(SECRET, { plan: "lifetime", id: crypto.randomUUID() });
    const r = await verifyCode(SECRET, code, NOW);
    expect(r).toMatchObject({ valid: true, plan: "lifetime" });
    expect(r.reason).toBeUndefined();
  });

  it("a minted pass code verifies valid and surfaces its expiry", async () => {
    const exp = future(30);
    const code = await signCode(SECRET, { plan: "pass", id: crypto.randomUUID(), exp });
    const r = await verifyCode(SECRET, code, NOW);
    expect(r).toMatchObject({ valid: true, plan: "pass", exp });
  });

  it("a tampered payload fails with bad-signature", async () => {
    const code = await signCode(SECRET, { plan: "lifetime", id: "a" });
    const [, sig] = code.split(".");
    const forged = b64urlEncode(JSON.stringify({ plan: "lifetime", id: "b" }));
    const r = await verifyCode(SECRET, `${forged}.${sig}`, NOW);
    expect(r).toMatchObject({ valid: false, reason: "bad-signature" });
  });

  it("a tampered signature fails with bad-signature", async () => {
    const code = await signCode(SECRET, { plan: "lifetime", id: "a" });
    const [payload] = code.split(".");
    const r = await verifyCode(SECRET, `${payload}.${b64urlEncode("nope")}`, NOW);
    expect(r).toMatchObject({ valid: false, reason: "bad-signature" });
  });

  it("the wrong secret fails with bad-signature", async () => {
    const code = await signCode(SECRET, { plan: "lifetime", id: "a" });
    const r = await verifyCode("other-secret", code, NOW);
    expect(r).toMatchObject({ valid: false, reason: "bad-signature" });
  });

  it("an expired pass fails with expired", async () => {
    const code = await signCode(SECRET, { plan: "pass", id: "a", exp: past(1) });
    const r = await verifyCode(SECRET, code, NOW);
    expect(r).toMatchObject({ valid: false, reason: "expired" });
  });

  it("a pass without exp fails with missing-exp", async () => {
    // Sign a pass payload directly without exp (bypasses the CLI's guard).
    const payload = { plan: "pass", id: "a" } as CodePayload;
    const code = await signCode(SECRET, payload);
    const r = await verifyCode(SECRET, code, NOW);
    expect(r).toMatchObject({ valid: false, reason: "missing-exp" });
  });

  it("malformed strings fail with malformed", async () => {
    for (const bad of ["", "no-dot", "a.b.c", ".", "x."]) {
      const r = await verifyCode(SECRET, bad, NOW);
      expect(r.valid).toBe(false);
      expect(r.reason).toBe("malformed");
    }
  });

  it("a missing secret fails with no-secret", async () => {
    const r = await verifyCode("", "a.b", NOW);
    expect(r).toMatchObject({ valid: false, reason: "no-secret" });
  });
});

describe("mint <-> verify byte-compatibility", () => {
  it("signCode is deterministic for the same payload + secret", async () => {
    const payload: CodePayload = { plan: "pass", id: "fixed-id", exp: future(10) };
    const a = await signCode(SECRET, payload);
    const b = await signCode(SECRET, payload);
    expect(a).toBe(b);
  });

  it("the code's signature equals hmacSign over the canonical payload", async () => {
    // The mint CLI and the runtime share signCode/hmacSign — this asserts the
    // wire format so they can never drift.
    const payload: CodePayload = { plan: "lifetime", id: "abc" };
    const code = await signCode(SECRET, payload);
    const [encoded, sig] = code.split(".");
    expect(b64urlDecodeToString(encoded)).toBe('{"plan":"lifetime","id":"abc"}');
    expect(sig).toBe(await hmacSign(SECRET, '{"plan":"lifetime","id":"abc"}'));
  });

  it("key order in the payload does not affect verification (canonicalized)", async () => {
    const code = await signCode(SECRET, { plan: "pass", id: "z", exp: future(5) });
    // Re-encode the payload with a different JSON key order; signature is over
    // the canonical form, so it must still verify.
    const reordered = b64urlEncode(
      JSON.stringify({ id: "z", exp: future(5), plan: "pass" })
    );
    const [, sig] = code.split(".");
    const r = await verifyCode(SECRET, `${reordered}.${sig}`, NOW);
    expect(r.valid).toBe(true);
  });
});

describe("session token", () => {
  it("signs and verifies, carrying plan and entitlement expiry", async () => {
    const entExp = future(30);
    const token = await signToken(SECRET, { plan: "pass", entExp, now: NOW });
    const r = await verifyToken(SECRET, token, NOW);
    expect(r.valid).toBe(true);
    expect(r.payload?.plan).toBe("pass");
    expect(r.payload?.entExp).toBe(entExp);
  });

  it("token exp is ~TOKEN_TTL_MS from now", async () => {
    const token = await signToken(SECRET, { plan: "lifetime", now: NOW });
    const r = await verifyToken(SECRET, token, NOW);
    expect(Date.parse(r.payload!.exp) - NOW.getTime()).toBe(TOKEN_TTL_MS);
  });

  it("rejects an expired token", async () => {
    const token = await signToken(SECRET, { plan: "lifetime", now: NOW });
    const later = new Date(NOW.getTime() + TOKEN_TTL_MS + 1000);
    const r = await verifyToken(SECRET, token, later);
    expect(r).toMatchObject({ valid: false, reason: "expired" });
  });

  it("rejects a tampered token", async () => {
    const token = await signToken(SECRET, { plan: "lifetime", now: NOW });
    const [payload] = token.split(".");
    const r = await verifyToken(SECRET, `${payload}.${b64urlEncode("forged")}`, NOW);
    expect(r).toMatchObject({ valid: false, reason: "bad-signature" });
  });
});
