import { z } from "zod";

export const libraryEntryActionSchema = z.object({
  storyId: z.uuid(),
  operation: z.enum(["move", "remove"]),
  shelf: z.enum(["reading", "want_to_read", "finished"]),
});
