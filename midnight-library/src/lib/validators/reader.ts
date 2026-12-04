import { z } from "zod";

const uuid = z.uuid();

export const readerProgressSchema = z.object({
  storyId: uuid,
  chapterId: uuid,
  scrollPct: z.coerce.number().min(0).max(1),
});

export const readerChapterSchema = z.object({ chapterId: uuid });

export const readerCommentSchema = readerChapterSchema.extend({
  body: z.string().trim().min(1).max(2000),
  parentId: uuid.optional(),
});

export const readerReportSchema = readerChapterSchema.extend({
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
  note: z.string().trim().max(1000),
});

export const readerSettingsSchema = z.object({
  theme: z.enum(["light", "dark", "sepia", "black"]),
  fontFamily: z.enum(["literata", "inter", "lexend"]),
  fontSize: z.number().int().min(14).max(28),
  lineHeight: z.number().min(1.4).max(2.2),
  paragraphSpacing: z.number().min(0.6).max(2.4),
  textWidth: z.number().int().min(520).max(900),
});

export const recordReadingSchema = z.object({
  words: z.number().int().min(0).max(3000),
  seconds: z.number().int().min(0).max(1800),
});

export type ReaderSettingsInput = z.infer<typeof readerSettingsSchema>;
