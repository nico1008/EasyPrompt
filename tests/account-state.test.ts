import { afterEach, expect, it, vi } from "vitest";
import { GET } from "@/app/api/account-state/route";

const { getUser, createClient, jar } = vi.hoisted(() => {
  const getUser = vi.fn();
  const jar = { has: () => true, delete: vi.fn(), set: vi.fn() };
  return { getUser, createClient: vi.fn(async (_: AbortSignal) => ({ auth: { getUser } })), jar };
});
vi.mock("next/headers", () => ({ cookies: async () => jar }));
vi.mock("@/lib/supabase/server", () => ({ createClient }));
vi.mock("@/lib/supabase/env", () => ({ isSupabaseConfigured: () => true }));

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

it("ends stalled account reads without clearing login cookies", async () => {
  vi.useFakeTimers();
  let finish!: (value: unknown) => void;
  getUser.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
  const pending = GET();
  await vi.advanceTimersByTimeAsync(4000);
  const response = await pending;
  expect(response.status).toBe(503);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(createClient.mock.calls[0][0].aborted).toBe(true);
  finish({ data: { user: null } });
  await vi.advanceTimersByTimeAsync(1);
  expect(jar.delete).not.toHaveBeenCalled();
});

it("clears a stale hint for a confirmed signed-out session", async () => {
  getUser.mockResolvedValueOnce({ data: { user: null } });
  const response = await GET();
  expect(response.status).toBe(200);
  expect(jar.delete).toHaveBeenCalledWith("easyprompt.auth");
});
