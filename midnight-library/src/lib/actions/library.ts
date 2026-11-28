"use server";

import { revalidatePath } from "next/cache";
import { canReadMature } from "@/lib/queries/stories";
import { createClient } from "@/lib/supabase/server";
import { libraryEntryActionSchema } from "@/lib/validators/library";

export type LibraryActionState = { error?: string; success?: string };

export async function updateLibraryEntryAction(
  _previous: LibraryActionState,
  formData: FormData,
): Promise<LibraryActionState> {
  const parsed = libraryEntryActionSchema.safeParse({
    storyId: formData.get("storyId"),
    operation: formData.get("operation"),
    shelf: formData.get("shelf"),
  });
  if (!parsed.success) return { error: "Choose a valid shelf action." };

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return { error: "Sign in to update your library." };

  const { data: story, error: storyError } = await supabase
    .from("stories")
    .select("id,slug,author_id,maturity,is_published,is_hidden")
    .eq("id", parsed.data.storyId)
    .eq("is_published", true)
    .eq("is_hidden", false)
    .maybeSingle();
  if (storyError || !story) {
    return { error: "This story is no longer available." };
  }
  if (parsed.data.operation === "move" && story.author_id === user.id) {
    return { error: "You cannot add your own story to your library." };
  }

  if (story.maturity === "mature") {
    const { data: profile } = await supabase
      .from("profiles")
      .select("birthdate,show_mature")
      .eq("id", user.id)
      .maybeSingle();
    if (!canReadMature(profile)) {
      return {
        error: "Confirm your age in settings before updating this story.",
      };
    }
  }

  if (parsed.data.operation === "remove") {
    const { error } = await supabase
      .from("library_entries")
      .delete()
      .eq("user_id", user.id)
      .eq("story_id", story.id);
    if (error)
      return { error: "This story could not be removed. Please try again." };
  } else {
    const { error } = await supabase.from("library_entries").upsert(
      {
        user_id: user.id,
        story_id: story.id,
        shelf: parsed.data.shelf,
      },
      { onConflict: "user_id,story_id" },
    );
    if (error)
      return { error: "Your shelf could not be updated. Please try again." };
  }

  revalidatePath("/library");
  return {
    success:
      parsed.data.operation === "remove"
        ? "Story removed from your library."
        : "Shelf updated.",
  };
}
