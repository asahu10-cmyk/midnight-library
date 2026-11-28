import { z } from "zod";

export const dailyGoalSchema = z.object({
  dailyGoalWords: z.coerce.number().int().min(100).max(20000),
});
