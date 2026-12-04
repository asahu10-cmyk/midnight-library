import { z } from "zod";

export const storyFormSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(120),
  blurb: z.string().trim().max(2000),
  coverUrl: z.string().url().max(2048).refine((value) => /^https?:\/\//i.test(value)).or(z.literal("")),
  genres: z.array(z.coerce.number().int().positive()).min(1).max(3),
  tags: z.array(z.string().trim().min(1).max(40)).max(15),
  language: z.string().trim().regex(/^[a-z]{2}(?:-[A-Z]{2})?$/).default("en"),
  status: z.enum(["ongoing", "completed", "hiatus"]),
  maturity: z.enum(["everyone", "teen", "mature"]),
  rightsConfirmed: z.literal(true, {
    error: "Confirm that you own or have the rights to publish this work.",
  }),
});

export const chapterSaveSchema = z.object({
  storyId: z.string().uuid(),
  chapterId: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(150),
  authorNote: z.string().trim().max(5000),
  html: z.string().max(100_000),
  content: z.unknown(),
  aiAssisted: z.boolean().optional(),
  intent: z.enum(["draft", "publish", "schedule", "autosave"]),
  scheduledFor: z.string().datetime().optional(),
});

export type StoryFormValues = z.infer<typeof storyFormSchema>;
