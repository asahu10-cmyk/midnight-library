import { describe, expect, it } from "vitest";
import { loginSchema, onboardingSchema, signupSchema } from "./auth";

describe("auth validators", () => {
  it("accepts a valid login", () => {
    expect(loginSchema.safeParse({ email: "reader@example.com", password: "nightpage" }).success).toBe(true);
  });

  it("rejects short usernames", () => {
    expect(signupSchema.safeParse({ email: "reader@example.com", password: "nightpage", username: "x!" }).success).toBe(false);
  });

  it("requires at least three genres", () => {
    expect(onboardingSchema.safeParse({
      displayName: "Midnight Reader",
      birthdate: "2000-01-01",
      genres: [1, 2],
      mature: false,
    }).success).toBe(false);
  });
});
