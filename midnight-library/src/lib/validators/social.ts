import { z } from "zod";

export const emailPrefsSchema = z.object({
  new_chapter: z.boolean(),
  comment_reply: z.boolean(),
});

export const commentBodySchema = z.string().trim().min(1).max(2000);

export const commentIdSchema = z.uuid();

export const commentReportSchema = z.object({
  commentId: z.uuid(),
  reason: z.enum([
    "copyright",
    "sexual_minors",
    "sexual_content",
    "hate",
    "harassment",
    "spam",
    "violence",
    "other",
  ]),
  note: z.string().trim().max(1000).default(""),
});
