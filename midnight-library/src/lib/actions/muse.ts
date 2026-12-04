"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAiEnabled } from "@/lib/ai/config";
import { learnStoryStyle } from "@/lib/ai/style";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const profileSchema = z.object({
  pov: z.string().max(100).optional(),
  tense: z.string().max(100).optional(),
  voice: z.string().max(500).optional(),
  sentence_rhythm: z.string().max(500).optional(),
  dialogue_style: z.string().max(500).optional(),
  diction: z.string().max(500).optional(),
  pacing: z.string().max(500).optional(),
  devices: z.array(z.string().max(200)).max(20).optional(),
  avoid: z.array(z.string().max(200)).max(20).optional(),
}).strict();

const saveSchema = z.object({
  storyId: z.string().uuid(),
  authorNotes: z.string().trim().max(5000),
  worldNotes: z.string().trim().max(5000),
  charactersText: z.string().max(5000),
  styleProfileText: z.string().max(5000),
});

async function ownedStory(storyId: string) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new Error("Sign in to manage story memory.");
  const admin = createAdminClient();
  const { data: story, error } = await admin.from("stories")
    .select("id,author_id")
    .eq("id", storyId)
    .maybeSingle();
  if (error) throw new Error("Story memory could not be checked.");
  if (!story || story.author_id !== user.id) throw new Error("You cannot edit this story's memory.");
  return { admin, user, story };
}

export async function saveStoryMemoryAction(input: unknown) {
  try {
    requireAiEnabled();
    const parsed = saveSchema.safeParse(input);
    if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check your voice and memory notes." };
    const { admin, story } = await ownedStory(parsed.data.storyId);
    let styleProfile: unknown;
    try {
      styleProfile = JSON.parse(parsed.data.styleProfileText);
    } catch {
      return { error: "The style profile must be valid JSON." };
    }
    const parsedProfile = profileSchema.safeParse(styleProfile);
    if (!parsedProfile.success) return { error: "The style profile has fields or values Muse cannot use." };
    const characters = parsed.data.charactersText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const separator = line.indexOf("—");
        return separator < 0
          ? { name: line }
          : { name: line.slice(0, separator).trim(), notes: line.slice(separator + 1).trim() };
      });
    const { error } = await admin.from("story_bible").upsert({
      story_id: story.id,
      author_notes: parsed.data.authorNotes || null,
      world_notes: parsed.data.worldNotes || null,
      characters,
      style_profile: parsedProfile.data,
      updated_at: new Date().toISOString(),
    }, { onConflict: "story_id" });
    if (error) throw new Error("Voice and memory notes could not be saved.");
    revalidatePath(`/studio/story/${story.id}`);
    return { success: "Voice and memory saved." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Voice and memory could not be saved." };
  }
}

export async function learnStoryStyleAction(storyId: string) {
  try {
    requireAiEnabled();
    const { user, story } = await ownedStory(storyId);
    const profile = await learnStoryStyle(story.id, user.id);
    revalidatePath(`/studio/story/${story.id}`);
    return { profile };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Your style could not be learned." };
  }
}
