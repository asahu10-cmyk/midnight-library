import { describe, expect, it } from "vitest";
import { chapterSaveSchema } from "../validators/studio";
import { countChapterWords, sanitizeChapterHtml, sanitizeChapterJson } from "./studio-content";

describe("writer chapter content", () => {
  it("strips script tags, unsafe attributes, and executable links", () => {
    const clean = sanitizeChapterHtml(
      '<p onclick="alert(1)">A quiet line</p><script>alert("xss")</script><a href="javascript:alert(1)">link</a>',
    );
    expect(clean).toContain("<p>A quiet line</p>");
    expect(clean).not.toMatch(/script|onclick|javascript|alert/i);
  });

  it("keeps the editor JSON within its formatting allowlist", () => {
    const clean = sanitizeChapterJson({
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 6, onclick: "x" }, content: [{ type: "text", text: "Chapter" }] },
        { type: "paragraph", content: [{ type: "text", text: "unsafe link", marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }] }] },
      ],
    }) as { content: { attrs?: { level: number }; content?: { marks?: unknown[] }[] }[] };
    expect(clean.content[0]?.attrs?.level).toBe(2);
    expect(clean.content[1]?.content?.[0]?.marks).toBeUndefined();
    expect(() => sanitizeChapterJson({ type: "image", attrs: { src: "x" } })).toThrow();
  });

  it("counts words from sanitized text and rejects oversized chapters", () => {
    expect(countChapterWords("<p>Midnight &amp; rain—together.</p>")).toBe(3);
    const result = chapterSaveSchema.safeParse({
      storyId: "00000000-0000-4000-8000-000000000001",
      title: "Chapter",
      authorNote: "",
      html: "x".repeat(100_001),
      content: { type: "doc" },
      intent: "autosave",
    });
    expect(result.success).toBe(false);
  });
});
