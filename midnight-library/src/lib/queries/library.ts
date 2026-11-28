import "server-only";

import { createClient } from "@/lib/supabase/server";

export type LibraryItem = {
  story_id: string;
  title: string;
  slug: string;
  cover_url: string | null;
  author_id: string;
  author_username: string;
  author_display_name: string | null;
  shelf: "reading" | "want_to_read" | "finished" | null;
  is_following: boolean;
  has_library_entry: boolean;
  chapter_count: number;
  chapters_read: number;
  last_chapter_at: string | null;
  resume_chapter_number: number | null;
  current_chapter_title: string | null;
  scroll_pct: number | null;
  last_read_at: string | null;
  added_at: string | null;
  followed_at: string | null;
  new_chapters: number;
};

export async function getLibraryItems(userId: string): Promise<LibraryItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("library_with_progress", {
    uid: userId,
  });
  if (error) {
    console.error("Library query failed:", error.message);
    throw new Error("Your library could not be loaded.");
  }
  return (data ?? []) as LibraryItem[];
}
