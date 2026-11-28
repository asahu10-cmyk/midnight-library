import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export const signupSchema = loginSchema.extend({
  username: z.string().regex(/^[a-zA-Z0-9_]{3,24}$/, "Use 3–24 letters, numbers, or underscores."),
});

export const magicLinkSchema = z.object({
  email: z.email("Enter a valid email address."),
});

export const onboardingSchema = z.object({
  displayName: z.string().trim().min(2).max(60),
  birthdate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  genres: z.array(z.number().int().positive()).min(3).max(5),
  mature: z.boolean().default(false),
});
