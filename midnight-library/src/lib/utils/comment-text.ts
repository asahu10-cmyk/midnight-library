import sanitizeHtml from "sanitize-html";

export function toPlainCommentText(value: string) {
  return sanitizeHtml(value, { allowedTags: [], allowedAttributes: {} }).trim();
}
