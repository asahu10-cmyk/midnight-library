import { describe, expect, it } from "vitest";
import { libraryEntryActionSchema } from "./library";

describe("library entry actions", () => {
  const storyId = "6a381b5d-bd83-412e-92af-7c643fd19d07";

  it("accepts shelf changes and removals", () => {
    expect(
      libraryEntryActionSchema.safeParse({
        storyId,
        operation: "move",
        shelf: "finished",
      }).success,
    ).toBe(true);
    expect(
      libraryEntryActionSchema.safeParse({
        storyId,
        operation: "remove",
        shelf: "reading",
      }).success,
    ).toBe(true);
  });

  it("rejects unknown stories, operations, and shelves", () => {
    for (const input of [
      { storyId: "not-an-id", operation: "move", shelf: "reading" },
      { storyId, operation: "archive", shelf: "reading" },
      { storyId, operation: "move", shelf: "archived" },
    ]) {
      expect(libraryEntryActionSchema.safeParse(input).success).toBe(false);
    }
  });
});
