import { describe, expect, it } from "vitest";
import { proseToTiptap } from "./output";

describe("Muse output conversion", () => {
  it("strips HTML and scripts, then creates paragraphs and scene breaks", () => {
    const result = proseToTiptap("<script>alert(1)</script>\n\nA quiet ending.\n* * *\nA new scene.");
    expect(result).toEqual({
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "A quiet ending." }] },
        { type: "horizontalRule" },
        { type: "paragraph", content: [{ type: "text", text: "A new scene." }] },
      ],
    });
  });

  it("drops empty lines and whitespace-only output", () => {
    expect(proseToTiptap(" \n\n")).toEqual({ type: "doc", content: [] });
  });
});
