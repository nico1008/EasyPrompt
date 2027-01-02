import { afterEach, describe, expect, it, vi } from "vitest";
import { setBookmarkAction } from "@/lib/bookmarks/actions";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(), readSkill: vi.fn(), from: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/env", () => ({ isSupabaseConfigured: () => true }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser: mocks.getUser }, from: mocks.from }),
}));
vi.mock("@/lib/skills/repo", () => ({ readSkill: mocks.readSkill }));

const target = { kind: "skill", key: "pdf" } as const;
describe("Skill Favorites", () => {
  afterEach(() => vi.clearAllMocks());

  it("blocks signed-out writes before contacting the source", async () => {
    mocks.getUser.mockResolvedValueOnce({ data: { user: null } });
    expect((await setBookmarkAction(target, true)).error).toBeTruthy();
    expect(mocks.readSkill).not.toHaveBeenCalled();
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("rejects a missing source", async () => {
    mocks.getUser.mockResolvedValueOnce({ data: { user: { id: "owner" } } });
    mocks.readSkill.mockResolvedValueOnce(null);
    expect((await setBookmarkAction(target, true)).error).toBeTruthy();
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("stores only the reference and lets the owner remove it offline", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "owner" } } });
    mocks.readSkill.mockResolvedValueOnce({ title: "PDF", description: "Metadata" });
    const query = {
      select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValueOnce({ data: null }).mockResolvedValueOnce({ data: { id: "ref" } }),
      insert: vi.fn().mockResolvedValue({ error: null }), delete: vi.fn().mockReturnThis(),
    };
    mocks.from.mockReturnValue(query);
    expect((await setBookmarkAction(target, true)).bookmarked).toBe(true);
    expect(query.insert).toHaveBeenCalledWith({ owner_id: "owner", target_kind: "skill", target_key: "pdf" });
    expect((await setBookmarkAction(target, false)).bookmarked).toBe(false);
    expect(query.delete).toHaveBeenCalledOnce();
    expect(mocks.readSkill).toHaveBeenCalledOnce();
  });
});
