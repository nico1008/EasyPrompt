import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { middleware, config } from "@/middleware";

const { getUser, rpc } = vi.hoisted(() => ({ getUser: vi.fn(), rpc: vi.fn() }));
vi.mock("@supabase/ssr", () => ({ createServerClient: () => ({ auth: { getUser } }) }));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ rpc }), isAuthRetryableFetchError: () => true }));

const request = (path: string) => middleware(new NextRequest("https://example.org" + path));

describe("routing availability", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://test.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test");
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it("keeps public pages independent of Auth", () => {
    const matches = (url: string) => unstable_doesMiddlewareMatch({ config, url });
    for (const path of ["/", "/templates/a", "/prompts", "/workflows", "/skills/pdf", "/login", "/api/account-state", "/myriad"]) expect(matches(path)).toBe(false);
    for (const path of ["/my", "/my/prompts/abc", "/settings", "/p/testslug"]) expect(matches(path)).toBe(true);
  });

  it("preserves the return path for signed-out visitors", async () => {
    getUser.mockResolvedValueOnce({ data: { user: null } });
    const res = await request("/my?filter=skills");
    const url = new URL(res.headers.get("location")!);
    expect(url.pathname).toBe("/login");
    expect([...url.searchParams]).toEqual([["next", "/my?filter=skills"]]);
  });

  it("does not allow access or force logout when auth stalls", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    getUser.mockReturnValueOnce(new Promise(() => {}));
    const pending = request("/settings");
    await vi.advanceTimersByTimeAsync(4000);
    const response = await pending;
    expect(response.status).toBe(503);
    expect(response.headers.has("location")).toBe(false);
    expect(response.headers.get("cache-control")).toContain("no-store");
  });

  it("preserves public 410s without calling auth", async () => {
    rpc.mockResolvedValueOnce({ data: "deleted" });
    expect((await request("/p/testslug")).status).toBe(410);
    expect(getUser).not.toHaveBeenCalled();
  });

  it("does no network work when Supabase is disabled", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    expect((await request("/my")).status).toBe(200);
    expect(getUser).not.toHaveBeenCalled();
  });
});
