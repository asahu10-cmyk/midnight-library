import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { chunkText, htmlToText } from "./chunk";

describe("AI chapter chunking", () => {
  it("strips markup, executable tags, and keeps paragraph boundaries readable", () => {
    expect(htmlToText("<p>First &amp; foremost</p><script>alert(1)</script><p>Second paragraph</p>"))
      .toBe("First &amp; foremost\nSecond paragraph");
  });

  it("splits long prose into bounded chunks with overlap", () => {
    const words = Array.from({ length: 700 }, (_, index) => `word${index}`);
    const chunks = chunkText(words.join(" "), { maxWords: 350, overlapWords: 50 });
    const lists = chunks.map((chunk) => chunk.split(/\s+/));
    expect(lists.map((chunk) => chunk.length)).toEqual([350, 350, 100]);
    expect(lists[0]?.slice(-50)).toEqual(lists[1]?.slice(0, 50));
    expect(lists[1]?.slice(-50)).toEqual(lists[2]?.slice(0, 50));
  });

  it("rejects an invalid overlap budget", () => {
    expect(() => chunkText("A paragraph", { maxWords: 10, overlapWords: 10 })).toThrow(RangeError);
  });
});
