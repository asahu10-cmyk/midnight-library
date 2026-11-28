import { z } from "zod";

export const reviewSchema = z.object({
  storyId: z.uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  body: z.string().trim().max(3000, "Reviews must be 3,000 characters or fewer."),
});

export const reviewIdSchema = z.object({
  storyId: z.uuid(),
});

export const storyActionSchema = z.object({
  storyId: z.uuid(),
});

export const addToLibrarySchema = storyActionSchema.extend({
  shelf: z.enum(["reading", "want_to_read", "finished"]),
});

export const storyReportSchema = z.object({
  storyId: z.uuid(),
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
  note: z.string().trim().max(1000, "The note must be 1,000 characters or fewer."),
});
