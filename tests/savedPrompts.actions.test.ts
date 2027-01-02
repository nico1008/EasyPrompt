import { beforeEach, describe, expect, it, vi } from "vitest";
import { updateManualPromptAction, updateSavedPromptAnswersAction } from "@/lib/savedPrompts/actions";

const db = vi.hoisted(() => ({
  getUser: vi.fn(),
  from: vi.fn(),
  revalidate: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: db.revalidate }));
vi.mock("@/lib/supabase/env", () => ({ isSupabaseConfigured: () => true }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser: db.getUser }, from: db.from }),
}));

describe("Prompt updates", () => {
  const query = {
    update: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    is: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn(),
  };
  const form = new FormData();
  form.set("id", "target");
  form.set("body", "A Prompt");
  form.set("answers", JSON.stringify({ fields: { role: "Engineer" }, checks: {} }));

  beforeEach(() => {
    vi.clearAllMocks();
    db.from.mockReturnValue(query);
    db.getUser.mockResolvedValue({ data: { user: { id: "owner" } } });
  });

  for (const action of [updateManualPromptAction, updateSavedPromptAnswersAction]) {
    it(`${action.name} rejects signed-out writes`, async () => {
      db.getUser.mockResolvedValue({ data: { user: null } });
      expect((await action({}, form)).error).toBeTruthy();
      expect(db.from).not.toHaveBeenCalled();
    });

    it(`${action.name} does not report success for a missing or inaccessible row`, async () => {
      query.maybeSingle.mockResolvedValue({ data: null, error: null });
      expect((await action({}, form)).error).toBeTruthy();
      expect(query.eq).toHaveBeenCalledWith("owner_id", "owner");
      expect(query.eq).toHaveBeenCalledWith("id", "target");
      expect(db.revalidate).not.toHaveBeenCalled();
    });
  }

  it("only updates answers on the original answer-only row", async () => {
    query.maybeSingle.mockResolvedValue({ data: { id: "target" }, error: null });
    expect(await updateSavedPromptAnswersAction({}, form)).toEqual({ ok: true, savedId: "target" });
    expect(query.is).toHaveBeenCalledWith("body", null);
    expect(db.revalidate).toHaveBeenCalledWith("/my/prompts/target");
  });
});
