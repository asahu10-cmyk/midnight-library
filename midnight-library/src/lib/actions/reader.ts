"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { canReadMature } from "@/lib/queries/stories";
import { sendReplyEmail } from "@/lib/email/notifications";
import { toPlainCommentText } from "@/lib/utils/comment-text";
import {
  commentBodySchema,
  commentIdSchema,
  commentReportSchema,
} from "@/lib/validators/social";
import {
  readerChapterSchema,
  readerCommentSchema,
  readerProgressSchema,
  readerReportSchema,
  readerSettingsSchema,
  recordReadingSchema,
} from "@/lib/validators/reader";

type ActionResult = { error?: string; success?: string; voted?: boolean };

async function currentUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  return error || !user ? null : { supabase, user };
}

async function accessibleChapter(
  supabase: Awaited<ReturnType<typeof createClient>>,
  chapterId: string,
  userId: string,
) {
  const { data: chapter } = await supabase
    .from("chapters")
    .select("id,story_id,number,status")
    .eq("id", chapterId)
    .eq("status", "published")
    .maybeSingle();
  if (!chapter) return null;

  const { data: story } = await supabase
    .from("stories")
    .select("id,slug,author_id,status,maturity,is_published,is_hidden")
    .eq("id", chapter.story_id)
    .eq("is_published", true)
    .eq("is_hidden", false)
    .maybeSingle();
  if (!story) return null;

  if (story.maturity === "mature") {
    const { data: profile } = await supabase
      .from("profiles")
      .select("birthdate,show_mature")
      .eq("id", userId)
      .maybeSingle();
    if (!canReadMature(profile)) return null;
  }
  return { chapter, story };
}

export async function recordChapterViewAction(chapterId: string) {
  if (!readerChapterSchema.safeParse({ chapterId }).success) return;
  const cookieStore = await cookies();
  const cookieName = `reader-view-${chapterId}`;
  if (cookieStore.get(cookieName)) return;

  const supabase = await createClient();
  const { data: chapter } = await supabase
    .from("chapters")
    .select("id,story_id")
    .eq("id", chapterId)
    .eq("status", "published")
    .maybeSingle();
  if (!chapter) return;
  const { data: story } = await supabase
    .from("stories")
    .select("id,maturity,is_published,is_hidden")
    .eq("id", chapter.story_id)
    .eq("is_published", true)
    .eq("is_hidden", false)
    .maybeSingle();
  if (!story) return;
  if (story.maturity === "mature") {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return;
    const { data: profile } = await supabase
      .from("profiles")
      .select("birthdate,show_mature")
      .eq("id", auth.user.id)
      .maybeSingle();
    if (!canReadMature(profile)) return;
  }

  const admin = createAdminClient();
  const { error } = await admin.rpc("increment_chapter_view", {
    cid: chapterId,
  });
  if (error) return;
  cookieStore.set(cookieName, "1", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60,
    path: "/",
  });
}

export async function saveReaderProgressAction(
  input: unknown,
): Promise<ActionResult> {
  const parsed = readerProgressSchema.safeParse(input);
  if (!parsed.success) return { error: "Reading position could not be saved." };
  const current = await currentUser();
  if (!current) return {};
  const { storyId, chapterId, scrollPct } = parsed.data;
  const access = await accessibleChapter(
    current.supabase,
    chapterId,
    current.user.id,
  );
  if (!access || access.story.id !== storyId) {
    return { error: "This chapter is no longer available." };
  }

  const { error } = await current.supabase
    .from("reading_progress")
    .upsert(
      {
        user_id: current.user.id,
        story_id: storyId,
        chapter_id: chapterId,
        scroll_pct: scrollPct,
      },
      { onConflict: "user_id,story_id" },
    );
  if (error) return { error: "Reading position could not be saved." };

  const { data: shelf } = await current.supabase
    .from("library_entries")
    .select("shelf")
    .eq("user_id", current.user.id)
    .eq("story_id", storyId)
    .maybeSingle();
  if (!shelf) {
    await current.supabase.from("library_entries").insert({
      user_id: current.user.id,
      story_id: storyId,
      shelf: "reading",
    });
  }

  if (access.story.status === "completed") {
    const { data: last } = await current.supabase
      .from("chapters")
      .select("number")
      .eq("story_id", storyId)
      .eq("status", "published")
      .order("number", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (last?.number === access.chapter.number && scrollPct >= 0.98) {
      await current.supabase
        .from("library_entries")
        .update({ shelf: "finished" })
        .eq("user_id", current.user.id)
        .eq("story_id", storyId);
    }
  }
  return {};
}

export async function recordReadingAction(
  input: unknown,
): Promise<ActionResult> {
  const parsed = recordReadingSchema.safeParse(input);
  if (!parsed.success)
    return { error: "Reading activity could not be recorded." };
  const current = await currentUser();
  if (!current) return {};
  const { error } = await current.supabase.rpc("record_reading", {
    p_words: parsed.data.words,
    p_seconds: parsed.data.seconds,
  });
  return error ? { error: "Reading activity could not be recorded." } : {};
}

export async function toggleChapterVoteAction(
  chapterId: string,
): Promise<ActionResult> {
  if (!readerChapterSchema.safeParse({ chapterId }).success)
    return { error: "Chapter not found." };
  const current = await currentUser();
  if (!current) return { error: "Sign in to vote for this chapter." };
  const access = await accessibleChapter(
    current.supabase,
    chapterId,
    current.user.id,
  );
  if (!access || access.story.author_id === current.user.id) {
    return { error: "You cannot vote for this chapter." };
  }
  const { data: existing, error: lookupError } = await current.supabase
    .from("chapter_votes")
    .select("chapter_id")
    .eq("user_id", current.user.id)
    .eq("chapter_id", chapterId)
    .maybeSingle();
  if (lookupError) return { error: "Vote status could not be checked." };

  const result = existing
    ? await current.supabase
        .from("chapter_votes")
        .delete()
        .eq("user_id", current.user.id)
        .eq("chapter_id", chapterId)
    : await current.supabase.from("chapter_votes").insert({
        user_id: current.user.id,
        chapter_id: chapterId,
      });
  return result.error
    ? { error: "Your vote could not be saved." }
    : {
        voted: !existing,
        success: existing ? "Vote removed." : "Chapter appreciated.",
      };
}

export async function addReaderBookmarkAction(
  chapterId: string,
  scrollPct: number,
): Promise<ActionResult> {
  if (
    !readerChapterSchema.safeParse({ chapterId }).success ||
    !Number.isFinite(scrollPct) ||
    scrollPct < 0 ||
    scrollPct > 1
  )
    return { error: "Bookmark could not be saved." };
  const current = await currentUser();
  if (!current) return { error: "Sign in to save a bookmark." };
  const access = await accessibleChapter(
    current.supabase,
    chapterId,
    current.user.id,
  );
  if (!access) return { error: "This chapter is no longer available." };
  const { error } = await current.supabase.from("bookmarks").insert({
    user_id: current.user.id,
    story_id: access.story.id,
    chapter_id: chapterId,
    scroll_pct: scrollPct,
  });
  return error
    ? { error: "Bookmark could not be saved." }
    : { success: "Bookmark saved." };
}

export async function addReaderCommentAction(
  input: unknown,
): Promise<{
  error?: string;
  comment?: {
    id: string;
    body: string;
    created_at: string;
    user_id: string;
    username: string;
    display_name: string | null;
  };
}> {
  const parsed = readerCommentSchema.safeParse(input);
  if (!parsed.success)
    return {
      error: parsed.error.issues[0]?.message ?? "Write a comment first.",
    };
  const current = await currentUser();
  if (!current) return { error: "Sign in to leave a whisper." };
  const { data: suspension } = await current.supabase.from("profiles")
    .select("suspended_until")
    .eq("id", current.user.id)
    .maybeSingle();
  if (suspension?.suspended_until && Date.parse(suspension.suspended_until) > Date.now()) {
    return { error: "Your account is suspended and cannot post comments." };
  }
  const access = await accessibleChapter(
    current.supabase,
    parsed.data.chapterId,
    current.user.id,
  );
  if (!access || access.story.author_id === current.user.id) {
    return { error: "You cannot comment on this chapter." };
  }
  if (parsed.data.parentId) {
    const { data: parent } = await current.supabase
      .from("comments")
      .select("id,parent_id,chapter_id")
      .eq("id", parsed.data.parentId)
      .maybeSingle();
    if (!parent || parent.parent_id || parent.chapter_id !== parsed.data.chapterId) {
      return { error: "Replies must be attached to a top-level comment in this chapter." };
    }
  }
  const { data: withinLimit, error: limitError } = await current.supabase
    .rpc("consume_comment_rate_limit");
  if (limitError || !withinLimit) {
    return { error: "You can post up to 10 comments per minute. Please try again shortly." };
  }
  const body = toPlainCommentText(parsed.data.body);
  const cleanBody = commentBodySchema.safeParse(body);
  if (!cleanBody.success) return { error: "Write a plain-text comment first." };
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("comments")
    .insert({
      chapter_id: parsed.data.chapterId,
      user_id: current.user.id,
      parent_id: parsed.data.parentId ?? null,
      body: cleanBody.data,
    })
    .select("id,body,created_at,user_id")
    .single();
  if (error || !data) return { error: "Your whisper could not be posted." };
  const { data: profile } = await current.supabase
    .from("profiles")
    .select("username,display_name")
    .eq("id", current.user.id)
    .maybeSingle();
  if (parsed.data.parentId) {
    try {
      await sendReplyEmail(data.id);
    } catch (emailError) {
      console.error("Reply email could not be sent:", emailError instanceof Error ? emailError.message : "unknown error");
    }
  }
  return {
    comment: {
      ...data,
      username: profile?.username ?? "reader",
      display_name: profile?.display_name ?? null,
    },
  };
}

export async function editReaderCommentAction(input: unknown): Promise<{ error?: string; comment?: { id: string; body: string; updated_at: string } }> {
  const parsed = z.object({ commentId: commentIdSchema, body: commentBodySchema }).safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Write a comment first." };
  const current = await currentUser();
  if (!current) return { error: "Sign in to edit your comment." };
  const { data: suspension } = await current.supabase.from("profiles")
    .select("suspended_until")
    .eq("id", current.user.id)
    .maybeSingle();
  if (suspension?.suspended_until && Date.parse(suspension.suspended_until) > Date.now()) {
    return { error: "Your account is suspended and cannot edit comments." };
  }
  const body = toPlainCommentText(parsed.data.body);
  const cleanBody = commentBodySchema.safeParse(body);
  if (!cleanBody.success) return { error: "Write a plain-text comment first." };
  const admin = createAdminClient();
  const { data, error } = await admin.from("comments")
    .update({ body: cleanBody.data, updated_at: new Date().toISOString() })
    .eq("id", parsed.data.commentId)
    .eq("user_id", current.user.id)
    .select("id,body,updated_at")
    .maybeSingle();
  if (error || !data) return { error: "Only your own comment can be edited." };
  return { comment: data };
}

export async function deleteReaderCommentAction(commentId: string): Promise<{ error?: string; deleted?: boolean }> {
  if (!commentIdSchema.safeParse(commentId).success) return { error: "Comment not found." };
  const current = await currentUser();
  if (!current) return { error: "Sign in to delete your comment." };
  const admin = createAdminClient();
  const { data, error } = await admin.from("comments")
    .delete()
    .eq("id", commentId)
    .eq("user_id", current.user.id)
    .select("id")
    .maybeSingle();
  return error || !data
    ? { error: "Only your own comment can be deleted." }
    : { deleted: true };
}

export async function reportReaderCommentAction(input: unknown): Promise<ActionResult> {
  const parsed = commentReportSchema.safeParse(input);
  if (!parsed.success) return { error: "Choose a report reason." };
  const current = await currentUser();
  if (!current) return { error: "Sign in to report a comment." };
  const { data: comment } = await current.supabase.from("comments")
    .select("id,user_id")
    .eq("id", parsed.data.commentId)
    .maybeSingle();
  if (!comment || comment.user_id === current.user.id) return { error: "This comment cannot be reported." };
  const { error } = await current.supabase.from("reports").insert({
    reporter_id: current.user.id,
    target_type: "comment",
    target_id: comment.id,
    reason: parsed.data.reason,
    note: parsed.data.note || null,
  });
  if (error?.code === "23505") return { success: "You have already reported this comment." };
  return error ? { error: "Your report could not be submitted." } : { success: "Thank you. The report has been sent to the moderation team." };
}

export async function reportReaderChapterAction(
  input: unknown,
): Promise<ActionResult> {
  const parsed = readerReportSchema.safeParse(input);
  if (!parsed.success) return { error: "Choose a report reason." };
  const current = await currentUser();
  if (!current) return { error: "Sign in to report a chapter." };
  const access = await accessibleChapter(
    current.supabase,
    parsed.data.chapterId,
    current.user.id,
  );
  if (!access || access.story.author_id === current.user.id) {
    return { error: "This chapter cannot be reported." };
  }
  const { error } = await current.supabase.from("reports").insert({
    reporter_id: current.user.id,
    target_type: "chapter",
    target_id: parsed.data.chapterId,
    reason: parsed.data.reason,
    note: parsed.data.note || null,
  });
  if (error?.code === "23505")
    return { success: "You have already reported this chapter." };
  return error
    ? { error: "Your report could not be submitted." }
    : {
        success: "Thank you. Your report has been sent to the moderation team.",
      };
}

export async function saveReaderSettingsAction(
  input: unknown,
): Promise<ActionResult> {
  const parsed = readerSettingsSchema.safeParse(input);
  if (!parsed.success) return { error: "Reader settings could not be synced." };
  const current = await currentUser();
  if (!current) return {};
  const { error } = await current.supabase
    .from("profiles")
    .update({ reader_settings: parsed.data })
    .eq("id", current.user.id);
  return error ? { error: "Reader settings could not be synced." } : {};
}
