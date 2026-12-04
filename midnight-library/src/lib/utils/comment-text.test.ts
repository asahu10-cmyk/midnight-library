import { describe, expect, it } from "vitest";
import { toPlainCommentText } from "./comment-text";

describe("plain comment text", () => {
  it("removes markup while preserving readable text and plain URLs", () => {
    expect(toPlainCommentText('<strong>Night note</strong> <a href="https://example.com">link</a> https://example.com'))
      .toBe("Night note link https://example.com");
  });
});
