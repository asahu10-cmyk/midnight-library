"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { sendNewChapterEmails } from "@/lib/email/notifications";
import { chapterSaveSchema, storyFormSchema } from "@/lib/validators/studio";
import { countChapterWords, sanitizeChapterHtml, sanitizeChapterJson } from "@/lib/utils/studio-content";
import { indexChapter, refreshStoryEmbeddingForOwner } from "@/lib/ai/index-chapter";

export type StudioActionState = { error?: string; success?: string };

async function signedIn() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  const { data: profile } = await supabase.from("profiles")
    .select("suspended_until")
    .eq("id", user.id)
    .maybeSingle();
  return {
    user,
    supabase,
    suspended: Boolean(profile?.suspended_until && Date.parse(profile.suspended_until) > Date.now()),
  };
}

function parseStoryForm(formData: FormData) {
  const genres = formData.getAll("genres").map(Number);
  const tags = String(formData.get("tags") ?? "")
    .split(/[,\n]/)
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean);
  return storyFormSchema.safeParse({
    id: String(formData.get("id") ?? "") || undefined,
    title: formData.get("title"),
    blurb: formData.get("blurb") ?? "",
    coverUrl: formData.get("coverUrl") ?? "",
    genres: [...new Set(genres)],
    tags: [...new Set(tags)],
    language: formData.get("language") ?? "en",
    status: formData.get("status"),
    maturity: formData.get("maturity"),
    rightsConfirmed: formData.get("rightsConfirmed") === "on",
  });
}

function makeSlug(title: string) {
  return title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 100) || "story";
}

export async function saveStoryAction(
  _previous: StudioActionState,
  formData: FormData,
): Promise<StudioActionState> {
  const parsed = parseStoryForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the story details." };
  }
  const current = await signedIn();
  if (!current) return { error: "Sign in to use the writer studio." };
  if (current.suspended) return { error: "Your account is suspended and cannot publish or edit stories." };
  const admin = createAdminClient();
  const values = {
    title: parsed.data.title,
    blurb: parsed.data.blurb || null,
    cover_url: parsed.data.coverUrl || null,
    language: parsed.data.language,
    status: parsed.data.status,
    maturity: parsed.data.maturity,
    tags: parsed.data.tags,
    rights_confirmed: true,
  };
  const id = parsed.data.id;
  let storyId = id;

  if (id) {
    const { data: owned } = await admin.from("stories").select("id,author_id,slug").eq("id", id).maybeSingle();
    if (!owned || owned.author_id !== current.user.id) return { error: "You cannot edit this story." };
    const { error } = await admin.from("stories").update(values).eq("id", id);
    if (error) return { error: "The story could not be saved. Please try again." };
  } else {
    const baseSlug = makeSlug(parsed.data.title);
    let created = false;
    for (let attempt = 0; attempt < 20 && !created; attempt++) {
      const suffix = attempt === 0 ? "" : `-${attempt + 1}`;
      const slug = `${baseSlug.slice(0, 110 - suffix.length)}${suffix}`;
      const { data: collision } = await admin.from("stories").select("id").eq("slug", slug).maybeSingle();
      if (collision) continue;
      const { data, error } = await admin.from("stories").insert({
        ...values,
        author_id: current.user.id,
        slug,
      }).select("id").single();
      if (error?.code === "23505") continue;
      if (error || !data) return { error: "The story could not be created. Please try again." };
      storyId = data.id;
      created = true;
    }
    if (!created || !storyId) return { error: "A unique story address could not be created. Try another title." };
    const { error: roleError } = await admin.from("profiles").update({ role: "writer" }).eq("id", current.user.id);
    if (roleError) {
      await admin.from("stories").delete().eq("id", storyId);
      return { error: "Your writer profile could not be set up. Please try again." };
    }
  }

  if (!storyId) return { error: "The story could not be saved." };
  const savedStoryId = storyId;
  const { error: clearGenresError } = await admin.from("story_genres").delete().eq("story_id", savedStoryId);
  if (clearGenresError) return { error: "Story details saved, but its genres could not be updated." };
  const { error: genreError } = await admin.from("story_genres").insert(
    parsed.data.genres.map((genre_id) => ({ story_id: savedStoryId, genre_id })),
  );
  if (genreError) return { error: "Choose valid genres and try again." };

  after(async () => {
    try {
      await refreshStoryEmbeddingForOwner(savedStoryId, current.user.id);
    } catch (error) {
      console.error("Story search indexing failed:", error instanceof Error ? error.message : "unknown error");
    }
  });
  revalidatePath("/studio");
  revalidatePath(`/studio/story/${storyId}`);
  if (id) {
    const { data: story } = await admin.from("stories").select("slug").eq("id", storyId).maybeSingle();
    if (story) revalidatePath(`/story/${story.slug}`);
  }
  if (!id) redirect(`/studio/story/${storyId}`);
  return { success: "Story details saved." };
}

export async function setStoryPublishedAction(storyId: string, publish: boolean) {
  const current = await signedIn();
  if (!current) return { error: "Sign in to manage this story." };
  if (current.suspended) return { error: "Your account is suspended and cannot publish stories." };
  const admin = createAdminClient();
  const { data: story } = await admin.from("stories")
    .select("id,author_id,rights_confirmed,slug")
    .eq("id", storyId).maybeSingle();
  if (!story || story.author_id !== current.user.id) return { error: "You cannot manage this story." };

  if (publish) {
    if (!story.rights_confirmed) return { error: "Confirm your publishing rights before publishing." };
    const { count } = await admin.from("chapters")
      .select("id", { count: "exact", head: true })
      .eq("story_id", story.id).eq("status", "published");
    if (!count) return { error: "Publish at least one chapter before publishing the story." };
  }
  const { error } = await admin.from("stories").update({
    is_published: publish,
    ...(publish ? { published_at: new Date().toISOString() } : {}),
  }).eq("id", story.id);
  if (error) return { error: "The story's visibility could not be updated." };
  revalidatePath("/studio");
  revalidatePath(`/studio/story/${story.id}`);
  revalidatePath(`/story/${story.slug}`);
  if (publish) {
    after(async () => {
      const { data: chapters, error: chaptersError } = await admin
        .from("chapters")
        .select("id")
        .eq("story_id", story.id)
        .eq("status", "published")
        .order("number", { ascending: true });
      if (chaptersError) {
        console.error("Published chapters could not be queued for indexing:", chaptersError.message);
        return;
      }
      for (const chapter of chapters ?? []) {
        try {
          await indexChapter(chapter.id, current.user.id);
        } catch (error) {
          console.error("Chapter indexing failed:", error instanceof Error ? error.message : "unknown error");
        }
      }
      try {
        await refreshStoryEmbeddingForOwner(story.id, current.user.id);
      } catch (error) {
        console.error("Story search indexing failed:", error instanceof Error ? error.message : "unknown error");
      }
    });
  }
  return { success: publish ? "Your story is now public." : "Your story is now unpublished." };
}

export async function createChapterAction(storyId: string) {
  const current = await signedIn();
  if (!current) return { error: "Sign in to create a chapter." };
  if (current.suspended) return { error: "Your account is suspended and cannot create chapters." };
  const admin = createAdminClient();
  const { data: story } = await admin.from("stories").select("id,author_id").eq("id", storyId).maybeSingle();
  if (!story || story.author_id !== current.user.id) return { error: "You cannot add chapters to this story." };
  const { data: last } = await admin.from("chapters").select("number")
    .eq("story_id", story.id).order("number", { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await admin.from("chapters").insert({
    story_id: story.id,
    number: (last?.number ?? 0) + 1,
    title: "Untitled chapter",
    content: { type: "doc", content: [{ type: "paragraph" }] },
  }).select("id").single();
  if (error || !data) return { error: "A new chapter could not be created." };
  revalidatePath(`/studio/story/${story.id}`);
  return { chapterId: data.id };
}

export async function deleteChapterAction(storyId: string, chapterId: string) {
  const current = await signedIn();
  if (!current) return { error: "Sign in to delete this chapter." };
  if (current.suspended) return { error: "Your account is suspended and cannot edit chapters." };
  const admin = createAdminClient();
  const { data: story } = await admin.from("stories").select("id,author_id,slug").eq("id", storyId).maybeSingle();
  if (!story || story.author_id !== current.user.id) return { error: "You cannot edit this story." };
  const { error } = await admin.from("chapters").delete().eq("id", chapterId).eq("story_id", story.id);
  if (error) return { error: "The chapter could not be deleted." };
  const { data: chapters } = await admin.from("chapters").select("id")
    .eq("story_id", story.id).order("number");
  const { error: orderError } = await admin.rpc("reorder_story_chapters", {
    p_story_id: story.id,
    p_chapter_ids: (chapters ?? []).map(({ id }) => id),
  });
  revalidatePath(`/studio/story/${story.id}`);
  revalidatePath(`/story/${story.slug}`);
  return orderError ? { error: "Chapter removed, but the list could not be reordered." } : { success: "Chapter deleted." };
}

export async function reorderChaptersAction(storyId: string, chapterIds: string[]) {
  const current = await signedIn();
  if (!current) return { error: "Sign in to reorder chapters." };
  if (current.suspended) return { error: "Your account is suspended and cannot edit chapters." };
  if (!Array.isArray(chapterIds) || chapterIds.length > 1000 || chapterIds.some((id) => !/^[0-9a-f-]{36}$/i.test(id))) {
    return { error: "The chapter order is invalid." };
  }
  const admin = createAdminClient();
  const { data: story } = await admin.from("stories").select("id,author_id,slug").eq("id", storyId).maybeSingle();
  if (!story || story.author_id !== current.user.id) return { error: "You cannot edit this story." };
  const { error } = await admin.rpc("reorder_story_chapters", {
    p_story_id: story.id,
    p_chapter_ids: chapterIds,
  });
  if (error) return { error: "The chapter order could not be saved." };
  revalidatePath(`/studio/story/${story.id}`);
  revalidatePath(`/story/${story.slug}`);
  return { success: "Chapter order saved." };
}

export async function saveChapterAction(input: unknown): Promise<StudioActionState> {
  const parsed = chapterSaveSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the chapter and try again." };
  const current = await signedIn();
  if (!current) return { error: "Sign in to save your chapter." };
  if (current.suspended) return { error: "Your account is suspended and cannot publish or edit chapters." };
  const admin = createAdminClient();
  const { data: story } = await admin.from("stories")
    .select("id,author_id,rights_confirmed,is_published,slug")
    .eq("id", parsed.data.storyId).maybeSingle();
  if (!story || story.author_id !== current.user.id) return { error: "You cannot edit this story." };
  const { data: previousChapter } = parsed.data.chapterId
    ? await admin.from("chapters").select("status")
      .eq("id", parsed.data.chapterId).eq("story_id", story.id).maybeSingle()
    : { data: null };

  let safeContent: unknown;
  try {
    safeContent = sanitizeChapterJson(parsed.data.content);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "The chapter formatting is invalid." };
  }
  const safeHtml = sanitizeChapterHtml(parsed.data.html);
  const wordCount = countChapterWords(safeHtml);
  if (parsed.data.intent === "publish" && (!story.rights_confirmed || wordCount < 1)) {
    return { error: wordCount < 1 ? "Add some words before publishing this chapter." : "Confirm your publishing rights before publishing." };
  }
  if (parsed.data.intent === "schedule") {
    const when = parsed.data.scheduledFor ? new Date(parsed.data.scheduledFor) : null;
    if (!when || when.getTime() <= Date.now() || when.getTime() > Date.now() + 366 * 24 * 60 * 60 * 1000) {
      return { error: "Choose a future date within the next year." };
    }
    if (!story.rights_confirmed || !story.is_published) {
      return { error: "Publish the story and confirm your rights before scheduling a chapter." };
    }
  }

  let status: "draft" | "scheduled" | "published" | undefined;
  if (parsed.data.intent === "draft") status = "draft";
  if (parsed.data.intent === "publish") status = "published";
  if (parsed.data.intent === "schedule") status = "scheduled";
  const values = {
    title: parsed.data.title,
    author_note: parsed.data.authorNote || null,
    content: safeContent as never,
    content_html: safeHtml,
    word_count: wordCount,
    ...(parsed.data.aiAssisted !== undefined ? { ai_assisted: parsed.data.aiAssisted } : {}),
    ...(status ? { status } : {}),
    ...(parsed.data.intent === "publish" ? { published_at: new Date().toISOString(), scheduled_for: null } : {}),
    ...(parsed.data.intent === "schedule" ? { scheduled_for: parsed.data.scheduledFor, published_at: null } : {}),
    ...(parsed.data.intent === "draft" ? { scheduled_for: null, published_at: null } : {}),
  };
  const result = parsed.data.chapterId
    ? await admin.from("chapters").update(values).eq("id", parsed.data.chapterId).eq("story_id", story.id).select("id").maybeSingle()
    : await (async () => {
        const { data: last } = await admin.from("chapters").select("number")
          .eq("story_id", story.id).order("number", { ascending: false }).limit(1).maybeSingle();
        return admin.from("chapters").insert({
          ...values,
          story_id: story.id,
          number: (last?.number ?? 0) + 1,
          content: safeContent as never,
        }).select("id").single();
      })();
  if (result.error || !result.data) return { error: "The chapter could not be saved. Your local draft is still available." };

  if (parsed.data.intent === "publish") {
    await admin.from("stories").update({ is_published: true, published_at: new Date().toISOString() }).eq("id", story.id);
    if (previousChapter?.status !== "published") {
      try {
        await sendNewChapterEmails(result.data.id);
      } catch (error) {
        console.error("New chapter email delivery failed:", error instanceof Error ? error.message : "unknown error");
      }
    }
  }
  const savedChapterId = result.data.id;
  after(async () => {
    try {
      await indexChapter(savedChapterId, current.user.id);
    } catch (error) {
      console.error("Chapter indexing failed:", error instanceof Error ? error.message : "unknown error");
    }
  });
  revalidatePath(`/studio/story/${story.id}`);
  revalidatePath(`/studio/story/${story.id}/chapter/${result.data.id}`);
  revalidatePath(`/story/${story.slug}`);
  return { success: parsed.data.intent === "publish" ? "Chapter published." : parsed.data.intent === "schedule" ? "Chapter scheduled." : "Saved." };
}
