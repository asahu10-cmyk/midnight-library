import sanitizeHtml from "sanitize-html";

export const chapterHtmlOptions: sanitizeHtml.IOptions = {
  allowedTags: [
    "p", "br", "strong", "b", "em", "i", "u", "s", "strike", "code",
    "h2", "h3", "blockquote", "hr", "ul", "ol", "li", "a",
  ],
  allowedAttributes: { a: ["href", "target", "rel"] },
  allowedSchemes: ["http", "https"],
  transformTags: {
    a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer", target: "_blank" }),
  },
  disallowedTagsMode: "discard",
};

const allowedMarks = new Set(["bold", "italic", "underline", "strike", "code", "link"]);
const allowedNodes = new Set([
  "doc", "paragraph", "text", "heading", "blockquote", "horizontalRule",
  "bulletList", "orderedList", "listItem", "hardBreak",
]);

export function sanitizeChapterJson(value: unknown, depth = 0, budget = { count: 0 }): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value) || depth > 30 || ++budget.count > 10_000) {
    throw new Error("The chapter contains invalid formatting.");
  }
  const node = value as Record<string, unknown>;
  if (typeof node.type !== "string" || !allowedNodes.has(node.type)) {
    throw new Error("The chapter contains unsupported formatting.");
  }
  if (node.type === "text") {
    if (typeof node.text !== "string" || node.text.length > 100_000) {
      throw new Error("The chapter text is invalid.");
    }
    const marks = Array.isArray(node.marks) ? node.marks.flatMap((mark) => {
      if (!mark || typeof mark !== "object") return [];
      const item = mark as Record<string, unknown>;
      if (typeof item.type !== "string" || !allowedMarks.has(item.type)) return [];
      if (item.type === "link") {
        const href = (item.attrs as Record<string, unknown> | undefined)?.href;
        if (typeof href !== "string" || !/^https?:\/\//i.test(href)) return [];
        return [{ type: "link", attrs: { href: href.slice(0, 2048) } }];
      }
      return [{ type: item.type }];
    }) : undefined;
    return { type: "text", text: node.text, ...(marks?.length ? { marks } : {}) };
  }
  const attrs = node.type === "heading"
    ? { level: (node.attrs as Record<string, unknown> | undefined)?.level === 3 ? 3 : 2 }
    : undefined;
  const children = Array.isArray(node.content)
    ? node.content.map((child) => sanitizeChapterJson(child, depth + 1, budget))
    : undefined;
  return {
    type: node.type,
    ...(attrs ? { attrs } : {}),
    ...(children ? { content: children } : {}),
  };
}

export function sanitizeChapterHtml(html: string) {
  return sanitizeHtml(html, chapterHtmlOptions);
}

export function countChapterWords(html: string) {
  const plainText = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&(?:nbsp|amp|lt|gt|quot|#39|#\d+|#x[\da-f]+);/gi, " ");
  return plainText.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)?.length ?? 0;
}
