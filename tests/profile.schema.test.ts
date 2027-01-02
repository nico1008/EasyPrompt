import { describe, it, expect } from "vitest";
import { profileSchema } from "@/lib/auth/schemas";

describe("profileSchema", () => {
  it("accepts a username with bio", () => {
    const r = profileSchema.safeParse({ username: "nico", bio: "Builder of things." });
    expect(r.success).toBe(true);
  });

  it("rejects an over-long bio (>200)", () => {
    expect(profileSchema.safeParse({ username: "nico", bio: "x".repeat(201) }).success).toBe(false);
  });

  it("enforces username rules", () => {
    expect(profileSchema.safeParse({ username: "nico-1008" }).success).toBe(true);
    expect(profileSchema.safeParse({ username: "AB" }).success).toBe(false); // too short
    expect(profileSchema.safeParse({ username: "has space" }).success).toBe(false);
    expect(profileSchema.safeParse({ username: "has--dash" }).success).toBe(false);
    expect(profileSchema.safeParse({ username: "Settings" }).success).toBe(false);
    expect(profileSchema.safeParse({ username: "pricing" }).success).toBe(false);
  });

  it("requires a username", () => {
    expect(profileSchema.safeParse({}).success).toBe(false);
  });
});
