import "server-only";

import sanitizeHtml from "sanitize-html";

export const DEFAULT_CHUNK_WORDS = 350;
export const DEFAULT_OVERLAP_WORDS = 50;

export function htmlToText(html: string) {
  const withBreaks = html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|h[1-6]|li|blockquote|pre)>/gi, "\n")
    .replace(/<hr\b[^>]*>/gi, "\n* * *\n");
  return sanitizeHtml(withBreaks, {
    allowedTags: [],
    allowedAttributes: {},
    disallowedTagsMode: "discard",
  })
    .replace(/&nbsp;/gi, " ")
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function chunkText(
  input: string,
  options: { maxWords?: number; overlapWords?: number } = {},
) {
  const maxWords = options.maxWords ?? DEFAULT_CHUNK_WORDS;
  const overlapWords = options.overlapWords ?? DEFAULT_OVERLAP_WORDS;
  if (!Number.isSafeInteger(maxWords) || maxWords < 1) {
    throw new RangeError("maxWords must be a positive integer.");
  }
  if (!Number.isSafeInteger(overlapWords) || overlapWords < 0 || overlapWords >= maxWords) {
    throw new RangeError("overlapWords must be a non-negative integer smaller than maxWords.");
  }

  const paragraphs = input
    .split(/\n\s*\n|\n/g)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const chunks: string[] = [];
  let current: string[] = [];

  const flush = () => {
    const text = current.join(" ").trim();
    if (text) chunks.push(text);
    current = text.split(/\s+/).filter(Boolean).slice(-overlapWords);
  };

  for (const paragraph of paragraphs) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (words.length > maxWords) {
      if (current.length) flush();
      let offset = 0;
      while (offset < words.length) {
        const slice = words.slice(offset, offset + maxWords);
        const text = slice.join(" ").trim();
        if (text) chunks.push(text);
        offset += maxWords - overlapWords;
      }
      current = [];
      continue;
    }

    if (current.length && current.length + words.length > maxWords) flush();
    current.push(...words);
  }
  if (current.length) {
    const text = current.join(" ").trim();
    if (text) chunks.push(text);
  }
  return chunks;
}
