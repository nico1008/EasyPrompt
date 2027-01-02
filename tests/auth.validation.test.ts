import { describe, it, expect } from "vitest";
import {
  emailSchema,
  passwordSchema,
  signInSchema,
  signUpSchema,
  updatePasswordSchema,
  profileSchema,
} from "@/lib/auth/schemas";
import { SIGNUP_CHECK_EMAIL } from "@/lib/auth/messages";
import { deriveUsernameFromEmail } from "@/lib/auth/usernames";

describe("auth schemas", () => {
  it("emailSchema accepts valid and rejects invalid", () => {
    expect(emailSchema.safeParse("a@b.com").success).toBe(true);
    expect(emailSchema.safeParse("nope").success).toBe(false);
  });

  it("passwordSchema enforces 8–72 chars", () => {
    expect(passwordSchema.safeParse("short").success).toBe(false);
    expect(passwordSchema.safeParse("longenough").success).toBe(true);
    expect(passwordSchema.safeParse("x".repeat(73)).success).toBe(false);
  });

  it("signUpSchema requires a valid email, username, and password", () => {
    expect(
      signUpSchema.safeParse({
        email: "a@b.com",
        username: "nico-1008",
        password: "longenough",
        confirmPassword: "longenough",
      }).success
    ).toBe(true);
    expect(signUpSchema.safeParse({ email: "a@b.com", password: "longenough" }).success).toBe(false);
    expect(
      signUpSchema.safeParse({
        email: "bad",
        username: "nico-1008",
        password: "longenough",
        confirmPassword: "longenough",
      }).success
    ).toBe(false);
  });

  it("signUpSchema rejects missing or mismatched password confirmation", () => {
    expect(
      signUpSchema.safeParse({
        email: "a@b.com",
        username: "nico-1008",
        password: "longenough",
      }).success
    ).toBe(false);

    const result = signUpSchema.safeParse({
      email: "a@b.com",
      username: "nico-1008",
      password: "longenough",
      confirmPassword: "different",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.confirmPassword).toContain("Passwords do not match.");
    }
  });

  it("signInSchema requires email and password only", () => {
    expect(signInSchema.safeParse({ email: "a@b.com", password: "secret" }).success).toBe(true);
    expect(
      signInSchema.safeParse({ email: "a@b.com", username: "nico", password: "secret" }).success
    ).toBe(true);
    expect(signInSchema.safeParse({ email: "a@b.com" }).success).toBe(false);
    expect(signInSchema.safeParse({ email: "bad", password: "secret" }).success).toBe(false);
    expect(signInSchema.safeParse({ email: "a@b.com", password: "" }).success).toBe(false);
  });

  it("profileSchema validates username format", () => {
    expect(profileSchema.safeParse({ username: "good-name1" }).success).toBe(true);
    expect(profileSchema.safeParse({ username: "good--name" }).success).toBe(false);
    expect(profileSchema.safeParse({ username: "templates" }).success).toBe(false);
    expect(profileSchema.safeParse({ username: "Bad Name!" }).success).toBe(false);
    expect(profileSchema.safeParse({ username: "ab" }).success).toBe(false); // too short
  });

  it("profileSchema requires a username", () => {
    expect(profileSchema.safeParse({}).success).toBe(false);
  });

  it("updatePasswordSchema rejects missing or mismatched password confirmation", () => {
    expect(
      updatePasswordSchema.safeParse({
        password: "longenough",
        confirmPassword: "longenough",
      }).success
    ).toBe(true);

    const result = updatePasswordSchema.safeParse({
      password: "longenough",
      confirmPassword: "different",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.confirmPassword).toContain("Passwords do not match.");
    }
  });

  it("derives a username from the email local part", () => {
    expect(deriveUsernameFromEmail("name@example.com")).toBe("name");
  });

  it("sanitizes derived usernames", () => {
    expect(deriveUsernameFromEmail("Nico.Example+Test_user @example.com")).toBe(
      "nico-example-test-user"
    );
    expect(deriveUsernameFromEmail("__Bad---Name__@example.com")).toBe("bad-name");
    expect(deriveUsernameFromEmail("a".repeat(40) + "@example.com")).toBe("a".repeat(30));
  });

  it("keeps duplicate-signup copy neutral", () => {
    expect(SIGNUP_CHECK_EMAIL).toContain("If this email can create an account");
    expect(SIGNUP_CHECK_EMAIL).toContain("If you already have an account");
    expect(SIGNUP_CHECK_EMAIL.toLowerCase()).not.toContain("already exists");
    expect(SIGNUP_CHECK_EMAIL.toLowerCase()).not.toContain("already registered");
  });
});
