export type ProseNode =
  | { type: "paragraph"; content: { type: "text"; text: string }[] }
  | { type: "horizontalRule" };

export function proseToTiptap(text: string) {
  const prose = text
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, "")
    .replace(/<[^>\n]*>/g, "");
  const content: ProseNode[] = [];
  let paragraph: string[] = [];
  const flushParagraph = () => {
    const value = paragraph.join(" ").trim();
    if (value) content.push({ type: "paragraph", content: [{ type: "text", text: value }] });
    paragraph = [];
  };
  for (const line of prose.replace(/\r\n?/g, "\n").split("\n")) {
    const trimmed = line.trim();
    if (trimmed === "* * *") {
      flushParagraph();
      content.push({ type: "horizontalRule" });
    } else if (!trimmed) {
      flushParagraph();
    } else {
      paragraph.push(trimmed);
    }
  }
  flushParagraph();
  return { type: "doc" as const, content };
}
