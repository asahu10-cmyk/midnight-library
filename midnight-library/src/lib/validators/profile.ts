import { z } from "zod";

const username = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9_]{3,24}$/, "Use 3–24 letters, numbers, or underscores.");

export const profileSettingsSchema = z.object({
  displayName: z.string().trim().min(2, "Use at least two characters.").max(60),
  bio: z.string().trim().max(500, "Bio must be 500 characters or fewer."),
  showMature: z.boolean(),
  dailyGoalWords: z.number().int().min(100).max(20000),
  readerTheme: z.enum(["midnight", "light", "sepia"]),
  fontSize: z.number().int().min(14).max(26),
  fontFamily: z.enum(["serif", "sans-serif"]),
  lineHeight: z.number().min(1.4).max(2),
});

export const usernameChangeSchema = z.object({ username });

export const emailChangeSchema = z.object({
  email: z.email("Enter a valid email address."),
});

export const passwordChangeSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters.").max(128),
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export const avatarKeySchema = z
  .string()
  .regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/i, "Choose a valid avatar image.");

export const profileIdSchema = z.uuid();

export const profileReportSchema = z.object({
  targetId: z.uuid(),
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
