import { describe, it, expect, beforeEach } from "vitest";
import { checkRateLimit, clientIp, __resetRateLimit } from "@/lib/rateLimit";

describe("checkRateLimit", () => {
  beforeEach(() => __resetRateLimit());

  it("allows up to the limit within a window", () => {
    for (let i = 0; i < 3; i++) {
      expect(checkRateLimit("k", 3, 1000, 0).ok).toBe(true);
    }
  });

  it("blocks the request past the limit and reports Retry-After seconds", () => {
    for (let i = 0; i < 3; i++) checkRateLimit("k", 3, 1000, 0);
    const blocked = checkRateLimit("k", 3, 1000, 0);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfter).toBe(1); // 1000ms window → 1s
    expect(blocked.remaining).toBe(0);
  });

  it("resets after the window elapses", () => {
    for (let i = 0; i < 3; i++) checkRateLimit("k", 3, 1000, 0);
    expect(checkRateLimit("k", 3, 1000, 999).ok).toBe(false);
    expect(checkRateLimit("k", 3, 1000, 1000).ok).toBe(true); // new window
  });

  it("tracks keys independently", () => {
    for (let i = 0; i < 3; i++) checkRateLimit("a", 3, 1000, 0);
    expect(checkRateLimit("a", 3, 1000, 0).ok).toBe(false);
    expect(checkRateLimit("b", 3, 1000, 0).ok).toBe(true);
  });
});

describe("clientIp", () => {
  it("takes the first hop of x-forwarded-for", () => {
    const req = new Request("https://x", { headers: { "x-forwarded-for": "1.2.3.4, 5.6.7.8" } });
    expect(clientIp(req)).toBe("1.2.3.4");
  });

  it("falls back to x-real-ip, then 'unknown'", () => {
    expect(clientIp(new Request("https://x", { headers: { "x-real-ip": "9.9.9.9" } }))).toBe("9.9.9.9");
    expect(clientIp(new Request("https://x"))).toBe("unknown");
  });
});
