import "server-only";

import { aiConfig } from "@/lib/ai/config";
import { indexChapter } from "@/lib/ai/index-chapter";
import { summarizeChapterForOwner } from "@/lib/ai/memory";
import { assertAiUser } from "@/lib/ai/usage";
import { createAdminClient } from "@/lib/supabase/admin";

export async function rebuildStoryMemory(storyId: string, userId: string) {
  await assertAiUser(userId);
  const admin = createAdminClient();
  const { data: story, error } = await admin
    .from("stories")
    .select("id,author_id")
    .eq("id", storyId)
    .maybeSingle();
  if (error) throw new Error("Story memory could not be loaded.");
  if (!story || story.author_id !== userId) throw new Error("You cannot rebuild this story's memory.");
  const { data: chapters, error: chaptersError } = await admin
    .from("chapters")
    .select("id")
    .eq("story_id", storyId)
    .order("number", { ascending: true });
  if (chaptersError) throw new Error("Story chapters could not be loaded.");
  for (const chapter of chapters ?? []) {
    await indexChapter(chapter.id, userId);
    if (aiConfig.enabled) await summarizeChapterForOwner(chapter.id, userId);
  }
  return chapters?.length ?? 0;
}
