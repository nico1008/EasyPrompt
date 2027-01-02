import { describe, expect, it } from "vitest";
import { TEMPLATES } from "@/data/templates";
import { communityTemplateFromRow } from "@/lib/community/template";
import type { Database } from "@/lib/supabase/types";

type Row = Database["public"]["Functions"]["community_template"]["Returns"][number];

function row(overrides: Partial<Row>): Row {
  return {
    kind: "user_template",
    title: "Community launch brief",
    payload: {},
    visibility: "public",
    author_username: "maker",
    author_display_name: null,
    ...overrides,
  };
}

describe("communityTemplateFromRow", () => {
  it("turns a structured community Template into a blank-fill Template model", () => {
    const reference = TEMPLATES[0];
    const result = communityTemplateFromRow(
      "community-launch-brief",
      row({
        payload: {
          category: reference.category,
          icon: reference.icon,
          blurb: "Plan a focused launch.",
          base_prompt: "Create a launch plan for {{product}}.",
          fields: [],
          checkboxes: [],
        },
      })
    );

    expect(result?.kind).toBe("user_template");
    if (result?.kind !== "user_template") throw new Error("Expected user Template");
    expect(result.template.slug).toBe("community-launch-brief");
    expect(result.template.id).toBe("community-community-launch-brief");
    expect(result.author?.username).toBe("maker");
  });

  it("turns a notebook Template into a runnable block document", () => {
    const result = communityTemplateFromRow(
      "research-plan",
      row({
        kind: "notebook",
        title: "Research plan",
        payload: {
          doc: {
            version: 1,
            title: "Research plan",
            blocks: [
              {
                kind: "section",
                id: "task",
                preset: "task",
                heading: "Task",
                body: "Create a research plan.",
                enabled: true,
                collapsed: false,
              },
            ],
          },
        },
      })
    );

    expect(result?.kind).toBe("notebook");
    expect(result?.text).toContain("Create a research plan.");
  });

  it("rejects malformed payloads instead of exposing a broken runner", () => {
    expect(communityTemplateFromRow("broken", row({ payload: { category: "missing" } }))).toBeNull();
  });
});
