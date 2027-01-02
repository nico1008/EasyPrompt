import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

const dev = {
  DEV_SUPABASE_REF: "testproject",
  NEXT_PUBLIC_SUPABASE_URL: "https://testproject.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-only",
};

function loadConfig(target: string, values: Record<string, string | undefined>) {
  return spawnSync(process.execPath, ["next.config.mjs"], {
    env: { NODE_ENV: "production", VERCEL_ENV: target, ...values },
    encoding: "utf8",
  });
}

describe("deployment boundaries", () => {
  it("allows anonymous previews and the configured test project", () => {
    expect(loadConfig("preview", {}).status).toBe(0);
    expect(loadConfig("preview", dev).status).toBe(0);
  });

  it("rejects unscoped, incomplete and mismatched preview credentials", () => {
    for (const values of [
      { ...dev, DEV_SUPABASE_REF: "" },
      { ...dev, NEXT_PUBLIC_SUPABASE_ANON_KEY: "" },
      { ...dev, NEXT_PUBLIC_SUPABASE_URL: "https://other.supabase.co" },
      { SUPABASE_SERVICE_ROLE_KEY: "test-only" },
    ]) {
      expect(loadConfig("preview", values).stderr).toContain("Check the DEV Supabase project");
    }
  });

  it("rejects DEV configuration on production", () => {
    expect(loadConfig("production", dev).stderr).toContain("Check the DEV Supabase project");
    expect(loadConfig("production", { ...dev, DEV_SUPABASE_REF: "" }).status).toBe(0);
  });
});
