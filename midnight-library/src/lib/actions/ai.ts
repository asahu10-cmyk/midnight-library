"use server";

import { revalidatePath } from "next/cache";
import { aiConfig } from "@/lib/ai/config";
import { rebuildStoryMemory } from "@/lib/ai/rebuild";
import { getCurrentUser } from "@/lib/supabase/auth";

export async function rebuildStoryMemoryAction(storyId: string) {
  if (!aiConfig.enabled) return { error: "AI features are unavailable right now." };
  const current = await getCurrentUser();
  if (!current) return { error: "Sign in to rebuild story memory." };
  try {
    const count = await rebuildStoryMemory(storyId, current.user.id);
    revalidatePath(`/studio/story/${storyId}`);
    return { success: `Story memory refreshed for ${count} chapter${count === 1 ? "" : "s"}.` };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Story memory could not be rebuilt." };
  }
}
