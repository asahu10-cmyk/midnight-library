import { describe, expect, it } from "vitest";
import {
  passwordChangeSchema,
  profileSettingsSchema,
  usernameChangeSchema,
} from "./profile";

describe("profile validators", () => {
  it("accepts supported profile and reader preferences", () => {
    expect(
      profileSettingsSchema.safeParse({
        displayName: "Night Reader",
        bio: "",
        showMature: false,
        dailyGoalWords: 1200,
        readerTheme: "sepia",
        fontSize: 18,
        fontFamily: "serif",
        lineHeight: 1.75,
      }).success,
    ).toBe(true);
  });

  it("rejects usernames outside the database constraint", () => {
    expect(usernameChangeSchema.safeParse({ username: "ab" }).success).toBe(false);
    expect(usernameChangeSchema.safeParse({ username: "valid_reader" }).success).toBe(true);
  });

  it("requires matching, sufficiently long passwords", () => {
    expect(
      passwordChangeSchema.safeParse({
        password: "moonlit-page",
        confirmPassword: "different",
      }).success,
    ).toBe(false);
  });
});
