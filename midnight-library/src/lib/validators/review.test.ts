import { describe, expect, it } from "vitest";
import { addToLibrarySchema, reviewSchema, storyReportSchema } from "./review";

const storyId = "73c81f6b-bbb6-4f2e-bd2f-6d3ed450b0fe";

describe("story interaction validators", () => {
  it("accepts integer star ratings and bounds review text", () => {
    expect(reviewSchema.safeParse({ storyId, rating: "5", body: "A quiet delight." }).success).toBe(true);
    expect(reviewSchema.safeParse({ storyId, rating: "6", body: "" }).success).toBe(false);
    expect(reviewSchema.safeParse({ storyId, rating: "2.5", body: "" }).success).toBe(false);
  });

  it("allows only supported shelves and report reasons", () => {
    expect(addToLibrarySchema.safeParse({ storyId, shelf: "reading" }).success).toBe(true);
    expect(addToLibrarySchema.safeParse({ storyId, shelf: "archived" }).success).toBe(false);
    expect(storyReportSchema.safeParse({ storyId, reason: "copyright", note: "" }).success).toBe(true);
    expect(storyReportSchema.safeParse({ storyId, reason: "other reason", note: "" }).success).toBe(false);
  });
});
