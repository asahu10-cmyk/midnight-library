import { describe, expect, it } from "vitest";
import {
  commentBodySchema,
  commentReportSchema,
  emailPrefsSchema,
} from "./social";

describe("social validators", () => {
  it("limits comments to non-empty text within the published maximum", () => {
    expect(commentBodySchema.safeParse("A thoughtful note.").success).toBe(true);
    expect(commentBodySchema.safeParse("   ").success).toBe(false);
    expect(commentBodySchema.safeParse("x".repeat(2001)).success).toBe(false);
  });

  it("accepts only the supported email preferences", () => {
    expect(emailPrefsSchema.safeParse({ new_chapter: true, comment_reply: false }).success).toBe(true);
    expect(emailPrefsSchema.safeParse({ new_chapter: "yes", comment_reply: false }).success).toBe(false);
  });

  it("requires a valid target and reason for comment reports", () => {
    const commentId = "11111111-1111-4111-8111-111111111111";
    expect(commentReportSchema.safeParse({ commentId, reason: "spam" }).success).toBe(true);
    expect(commentReportSchema.safeParse({ commentId, reason: "unsupported" }).success).toBe(false);
  });
});
