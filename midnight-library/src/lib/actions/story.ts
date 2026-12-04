"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { canReadMature } from "@/lib/queries/stories";
import {
  addToLibrarySchema,
  reviewIdSchema,
  reviewSchema,
  storyActionSchema,
  storyReportSchema,
} from "@/lib/validators/review";

export type StoryActionState = { error?: string; success?: string; following?: boolean };

async function signedIn() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  const { data: profile } = await supabase.from("profiles")
    .select("suspended_until")
    .eq("id", user.id)
    .maybeSingle();
  return {
    supabase,
    user,
    suspended: Boolean(profile?.suspended_until && Date.parse(profile.suspended_until) > Date.now()),
  };
}

async function publicStory(supabase: Awaited<ReturnType<typeof createClient>>, storyId: string) {
  const { data, error } = await supabase
    .from("stories")
    .select("id,slug,author_id,maturity,is_published,is_hidden")
    .eq("id", storyId)
    .eq("is_published", true)
    .eq("is_hidden", false)
    .maybeSingle();
  return error ? null : data;
}

async function mayEngageWithMatureStory(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  story: { maturity: string },
) {
  if (story.maturity !== "mature") return true;
  const { data: profile } = await supabase
    .from("profiles")
    .select("birthdate,show_mature")
    .eq("id", userId)
    .maybeSingle();
  return canReadMature(profile);
}

export async function addToLibraryAction(
  _previous: StoryActionState,
  formData: FormData,
): Promise<StoryActionState> {
  const parsed = addToLibrarySchema.safeParse({
    storyId: formData.get("storyId"),
    shelf: formData.get("shelf"),
  });
  if (!parsed.success) return { error: "Choose a valid shelf." };
  const current = await signedIn();
  if (!current) return { error: "Sign in to add stories to your library." };
  const story = await publicStory(current.supabase, parsed.data.storyId);
  if (!story || story.author_id === current.user.id) {
    return { error: "This story cannot be added to your library." };
  }
  if (!(await mayEngageWithMatureStory(current.supabase, current.user.id, story))) {
    return { error: "Confirm your age in settings before adding mature stories." };
  }
  const { error } = await current.supabase.from("library_entries").upsert(
    {
      user_id: current.user.id,
      story_id: story.id,
      shelf: parsed.data.shelf,
    },
    { onConflict: "user_id,story_id" },
  );
  if (error) return { error: "Your library could not be updated. Please try again." };
  revalidatePath(`/story/${story.slug}`);
  revalidatePath("/library");
  return { success: "Your shelf has been updated." };
}

export async function toggleStoryFollowAction(
  _previous: StoryActionState,
  formData: FormData,
): Promise<StoryActionState> {
  const parsed = storyActionSchema.safeParse({ storyId: formData.get("storyId") });
  if (!parsed.success) return { error: "This story is no longer available." };
  const current = await signedIn();
  if (!current) return { error: "Sign in to follow stories." };
  const story = await publicStory(current.supabase, parsed.data.storyId);
  if (!story || story.author_id === current.user.id) {
    return { error: "You cannot follow this story." };
  }
  if (!(await mayEngageWithMatureStory(current.supabase, current.user.id, story))) {
    return { error: "Confirm your age in settings before following mature stories." };
  }
  const { data: existing, error: lookupError } = await current.supabase
    .from("story_follows")
    .select("user_id")
    .eq("user_id", current.user.id)
    .eq("story_id", story.id)
    .maybeSingle();
  if (lookupError) return { error: "Follow status could not be checked." };

  const result = existing
    ? await current.supabase.from("story_follows")
        .delete()
        .eq("user_id", current.user.id)
        .eq("story_id", story.id)
    : await current.supabase.from("story_follows").insert({
        user_id: current.user.id,
        story_id: story.id,
      });
  if (result.error) return { error: "Your follow could not be updated. Please try again." };
  revalidatePath(`/story/${story.slug}`);
  return {
    success: existing ? "You are no longer following this story." : "You are now following this story.",
    following: !existing,
  };
}

export async function saveReviewAction(
  _previous: StoryActionState,
  formData: FormData,
): Promise<StoryActionState> {
  const parsed = reviewSchema.safeParse({
    storyId: formData.get("storyId"),
    rating: formData.get("rating"),
    body: formData.get("body") ?? "",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check your review and try again." };
  }
  const current = await signedIn();
  if (!current) return { error: "Sign in to leave a review." };
  if (current.suspended) return { error: "Your account is suspended and cannot publish reviews." };
  const story = await publicStory(current.supabase, parsed.data.storyId);
  if (!story || story.author_id === current.user.id) {
    return { error: "You cannot review this story." };
  }
  if (!(await mayEngageWithMatureStory(current.supabase, current.user.id, story))) {
    return { error: "Confirm your age in settings before reviewing mature stories." };
  }
  const { data: progress, error: progressError } = await current.supabase
    .from("reading_progress")
    .select("chapter_id")
    .eq("user_id", current.user.id)
    .eq("story_id", story.id)
    .maybeSingle();
  if (progressError || !progress?.chapter_id) {
    return { error: "Read at least one chapter before leaving a review." };
  }
  const { data: readChapter } = await current.supabase
    .from("chapters")
    .select("id")
    .eq("id", progress.chapter_id)
    .eq("story_id", story.id)
    .eq("status", "published")
    .maybeSingle();
  if (!readChapter) return { error: "Read at least one chapter before leaving a review." };

  const admin = createAdminClient();
  const { error } = await admin.from("reviews").upsert(
    {
      story_id: story.id,
      user_id: current.user.id,
      rating: parsed.data.rating,
      body: parsed.data.body || null,
    },
    { onConflict: "story_id,user_id" },
  );
  if (error) return { error: "Your review could not be saved. Please try again." };
  revalidatePath(`/story/${story.slug}`);
  return { success: "Your review has been saved." };
}

export async function deleteReviewAction(
  _previous: StoryActionState,
  formData: FormData,
): Promise<StoryActionState> {
  const parsed = reviewIdSchema.safeParse({ storyId: formData.get("storyId") });
  if (!parsed.success) return { error: "This review could not be found." };
  const current = await signedIn();
  if (!current) return { error: "Sign in to manage your review." };
  const story = await publicStory(current.supabase, parsed.data.storyId);
  if (!story) return { error: "This story is no longer available." };
  const admin = createAdminClient();
  const { error } = await admin
    .from("reviews")
    .delete()
    .eq("story_id", story.id)
    .eq("user_id", current.user.id);
  if (error) return { error: "Your review could not be deleted. Please try again." };
  revalidatePath(`/story/${story.slug}`);
  return { success: "Your review has been deleted." };
}

export async function reportStoryAction(
  _previous: StoryActionState,
  formData: FormData,
): Promise<StoryActionState> {
  const parsed = storyReportSchema.safeParse({
    storyId: formData.get("storyId"),
    reason: formData.get("reason"),
    note: formData.get("note") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Choose a report reason." };
  const current = await signedIn();
  if (!current) return { error: "Sign in to report a story." };
  const story = await publicStory(current.supabase, parsed.data.storyId);
  if (!story || story.author_id === current.user.id) {
    return { error: "This story cannot be reported." };
  }
  const { error } = await current.supabase.from("reports").insert({
    reporter_id: current.user.id,
    target_type: "story",
    target_id: story.id,
    reason: parsed.data.reason,
    note: parsed.data.note || null,
  });
  if (error?.code === "23505") return { success: "You have already reported this story." };
  if (error) return { error: "Your report could not be submitted. Please try again." };
  return { success: "Thank you. Your report has been sent to the moderation team." };
}
