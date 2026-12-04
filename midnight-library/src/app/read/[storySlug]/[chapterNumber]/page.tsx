import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  ReaderExperience,
  type ReaderChapter,
} from "@/components/reader/reader-experience";
import { canReadMature } from "@/lib/queries/stories";
import { getCurrentUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { aiConfig } from "@/lib/ai/config";

type Props = { params: Promise<{ storySlug: string; chapterNumber: string }> };

type ChapterRow = {
  id: string;
  number: number;
  title: string;
  content_html: string;
  word_count: number;
  author_note: string | null;
  view_count: number;
  vote_count: number;
  comment_count: number;
  ai_assisted: boolean;
  published_at: string | null;
  status: "draft" | "scheduled" | "published";
};

function toReaderChapter(chapter: ChapterRow): ReaderChapter {
  return {
    id: chapter.id,
    number: chapter.number,
    title: chapter.title,
    contentHtml: chapter.content_html,
    wordCount: chapter.word_count,
    authorNote: chapter.author_note,
    viewCount: chapter.view_count,
    voteCount: chapter.vote_count,
    commentCount: chapter.comment_count,
    aiAssisted: chapter.ai_assisted,
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { storySlug, chapterNumber } = await params;
  const supabase = await createClient();
  const { data: story } = await supabase
    .from("stories")
    .select("id,title")
    .eq("slug", storySlug)
    .maybeSingle();
  if (!story) return { title: "Chapter | Midnight Library" };
  const { data: chapter } = await supabase
    .from("chapters")
    .select("title")
    .eq("story_id", story.id)
    .eq("number", Number(chapterNumber))
    .maybeSingle();
  return {
    title: chapter
      ? `${chapter.title} — ${story.title} | Midnight Library`
      : `${story.title} | Midnight Library`,
    robots: { index: false, follow: true },
  };
}

export default async function ReaderPage({ params }: Props) {
  await connection();
  const [{ storySlug, chapterNumber }, current] = await Promise.all([
    params,
    getCurrentUser(),
  ]);
  const chapterNum = Number(chapterNumber);
  if (!Number.isSafeInteger(chapterNum) || chapterNum < 1) notFound();

  const supabase = await createClient();
  const { data: story, error: storyError } = await supabase
    .from("stories")
    .select(
      "id,title,slug,author_id,status,maturity,is_published,is_hidden,chapter_count",
    )
    .eq("slug", storySlug)
    .maybeSingle();
  if (storyError || !story) notFound();

  const userId = current?.user.id ?? null;
  const isAuthor = story.author_id === userId;
  const isStaff =
    current?.profile?.role === "admin" ||
    current?.profile?.role === "moderator";
  const mayPreview = isAuthor || isStaff;
  if ((!story.is_published || story.is_hidden) && !mayPreview) notFound();

  if (story.maturity === "mature" && !canReadMature(current?.profile)) {
    return (
      <main className="reader-gate">
        <section className="glass reader-gate-card">
          <p className="reader-kicker">Reader discretion</p>
          <h1>This story is for adults</h1>
          <p>
            Mature stories are available to readers aged 18 or older who have
            confirmed their age and enabled mature content.
          </p>
          <div className="reader-gate-actions">
            {current ? (
              <Link href="/settings">Review your age settings</Link>
            ) : (
              <Link href="/login">Sign in to continue</Link>
            )}
            <Link href={`/story/${story.slug}`}>Return to the story</Link>
          </div>
        </section>
      </main>
    );
  }

  const { data: chapter } = await supabase
    .from("chapters")
    .select(
      "id,number,title,content_html,word_count,author_note,view_count,vote_count,comment_count,published_at,status,ai_assisted",
    )
    .eq("story_id", story.id)
    .eq("number", chapterNum)
    .maybeSingle();

  if (!chapter || (chapter.status !== "published" && !mayPreview)) {
    return (
      <main className="reader-gate">
        <section className="glass reader-gate-card">
          <p className="reader-kicker">
            {chapter ? "Chapter locked" : "Chapter not found"}
          </p>
          <h1>
            {chapter
              ? "This chapter is not published yet"
              : "This chapter is unavailable"}
          </h1>
          <p>
            {chapter
              ? "The writer has not released this chapter. Return to the story to continue with available chapters."
              : "The requested chapter may have been removed or its number may have changed."}
          </p>
          <Link className="reader-primary-link" href={`/story/${story.slug}`}>
            Return to {story.title}
          </Link>
        </section>
      </main>
    );
  }

  const chapterListQuery = supabase
    .from("chapters")
    .select("id,number,title,status")
    .eq("story_id", story.id)
    .order("number", { ascending: true })
    .limit(500);
  const [
    { data: chapterRows },
    { data: author },
    { data: progress },
    { data: vote },
    { data: bookmarkRows },
    { data: authorFollow },
  ] = await Promise.all([
    mayPreview ? chapterListQuery : chapterListQuery.eq("status", "published"),
    supabase
      .from("profiles")
      .select("username,display_name")
      .eq("id", story.author_id)
      .maybeSingle(),
    userId
      ? supabase
          .from("reading_progress")
          .select("chapter_id,scroll_pct")
          .eq("user_id", userId)
          .eq("story_id", story.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    userId
      ? supabase
          .from("chapter_votes")
          .select("chapter_id")
          .eq("user_id", userId)
          .eq("chapter_id", chapter.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    userId
      ? supabase
          .from("bookmarks")
          .select("id,chapter_id,scroll_pct,note,created_at")
          .eq("user_id", userId)
          .eq("story_id", story.id)
          .order("created_at", { ascending: false })
          .limit(50)
      : Promise.resolve({ data: [] }),
    userId
      ? supabase
          .from("follows")
          .select("follower_id")
          .eq("follower_id", userId)
          .eq("followee_id", story.author_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const publishedRows = (chapterRows ?? []).filter(
    (row) => row.status === "published",
  );
  const currentIndex = (chapterRows ?? []).findIndex(
    (row) => row.id === chapter.id,
  );
  const previous = currentIndex > 0 ? chapterRows?.[currentIndex - 1] : null;
  const next = currentIndex >= 0 ? chapterRows?.[currentIndex + 1] : null;
  const nextPublished = next?.status === "published" ? next : null;
  const previousPublished = previous?.status === "published" ? previous : null;
  const [{ data: comments }, { data: bookmarkChapterRows }] = await Promise.all(
    [
      supabase
        .from("comments")
        .select("id,body,created_at,user_id")
        .eq("chapter_id", chapter.id)
        .eq("is_hidden", false)
        .is("parent_id", null)
        .order("created_at", { ascending: false })
        .limit(3),
      (bookmarkRows ?? []).length
        ? supabase
            .from("chapters")
            .select("id,number,title")
            .in(
              "id",
              (bookmarkRows ?? []).map((item) => item.chapter_id),
            )
        : Promise.resolve({ data: [] }),
    ],
  );
  const userIds = [
    ...new Set((comments ?? []).map((comment) => comment.user_id)),
  ];
  const { data: commenters } = userIds.length
    ? await supabase
        .from("profiles")
        .select("id,username,display_name")
        .in("id", userIds)
    : { data: [] };
  const commenterById = new Map(
    (commenters ?? []).map((profile) => [profile.id, profile]),
  );
  const bookmarkChapters = new Map(
    (bookmarkChapterRows ?? []).map((row) => [row.id, row]),
  );
  const bookmarkList = (bookmarkRows ?? []).flatMap((bookmark) => {
    const bookmarkedChapter = bookmarkChapters.get(bookmark.chapter_id);
    return bookmarkedChapter
      ? [
          {
            id: bookmark.id,
            chapterId: bookmark.chapter_id,
            chapterNumber: bookmarkedChapter.number,
            title: bookmarkedChapter.title,
            scrollPct: bookmark.scroll_pct,
          },
        ]
      : [];
  });
  const settings = current?.profile?.reader_settings as Record<
    string,
    unknown
  > | null;

  return (
    <main className="reader-page">
      <ReaderExperience
        story={{
          id: story.id,
          authorId: story.author_id,
          title: story.title,
          slug: story.slug,
          status: story.status,
          author: author?.display_name || author?.username || "Unknown author",
          chapterCount: publishedRows.length,
        }}
        chapter={toReaderChapter(chapter as ChapterRow)}
        nextNumber={nextPublished?.number ?? null}
        chapters={(chapterRows ?? [])
          .filter((row) => mayPreview || row.status === "published")
          .map(({ id, number, title }) => ({ id, number, title }))}
        previous={
          previousPublished
            ? {
                number: previousPublished.number,
                title: previousPublished.title,
              }
            : null
        }
        next={
          nextPublished
            ? { number: nextPublished.number, title: nextPublished.title }
            : null
        }
        voted={Boolean(vote)}
        authorFollowed={Boolean(authorFollow)}
        isSignedIn={Boolean(userId)}
        userId={userId}
        username={current?.profile?.username ?? null}
        displayName={current?.profile?.display_name ?? null}
        initialProgress={
          progress?.chapter_id === chapter.id
            ? (progress?.scroll_pct ?? null)
            : null
        }
        initialComments={(comments ?? []).map((comment) => {
          const commenter = commenterById.get(comment.user_id);
          return {
            id: comment.id,
            body: comment.body,
            createdAt: comment.created_at,
            username: commenter?.username ?? "reader",
            displayName: commenter?.display_name ?? null,
          };
        })}
        bookmarks={bookmarkList}
        initialSettings={settings}
        aiEnabled={aiConfig.enabled}
      />
      <noscript>
        <nav className="reader-nojs-nav" aria-label="Chapter navigation">
          {previousPublished && (
            <Link href={`/read/${story.slug}/${previousPublished.number}`}>
              Previous chapter
            </Link>
          )}
          {nextPublished && (
            <Link href={`/read/${story.slug}/${nextPublished.number}`}>
              Next chapter
            </Link>
          )}
          <Link href={`/story/${story.slug}`}>Table of contents</Link>
        </nav>
      </noscript>
    </main>
  );
}
