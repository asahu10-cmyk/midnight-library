import { NextResponse } from "next/server";
import { canReadMature } from "@/lib/queries/stories";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ storySlug: string; chapterNumber: string }> },
) {
  const { storySlug, chapterNumber } = await params;
  const number = Number(chapterNumber);
  if (!Number.isSafeInteger(number) || number < 1) {
    return NextResponse.json({ error: "Chapter not found." }, { status: 404 });
  }
  const supabase = await createClient();
  const { data: story } = await supabase
    .from("stories")
    .select("id,title,slug,author_id,status,maturity,is_published,is_hidden")
    .eq("slug", storySlug)
    .eq("is_published", true)
    .eq("is_hidden", false)
    .maybeSingle();
  if (!story)
    return NextResponse.json({ error: "Chapter not found." }, { status: 404 });

  const { data: auth } = await supabase.auth.getUser();
  if (story.maturity === "mature") {
    if (!auth.user)
      return NextResponse.json(
        { error: "This story is for adults." },
        { status: 403 },
      );
    const { data: profile } = await supabase
      .from("profiles")
      .select("birthdate,show_mature")
      .eq("id", auth.user.id)
      .maybeSingle();
    if (!canReadMature(profile)) {
      return NextResponse.json(
        { error: "This story is for adults." },
        { status: 403 },
      );
    }
  }
  const { data: chapter } = await supabase
    .from("chapters")
    .select(
      "id,number,title,content_html,word_count,author_note,view_count,vote_count,comment_count,published_at,ai_assisted",
    )
    .eq("story_id", story.id)
    .eq("number", number)
    .eq("status", "published")
    .maybeSingle();
  if (!chapter)
    return NextResponse.json({ error: "Chapter not found." }, { status: 404 });

  const { data: nextChapter } = await supabase
    .from("chapters")
    .select("number")
    .eq("story_id", story.id)
    .eq("status", "published")
    .gt("number", number)
    .order("number", { ascending: true })
    .limit(1)
    .maybeSingle();
  const commentsUrl = new URL(request.url);
  const fullComments = commentsUrl.searchParams.get("comments") === "full";
  const offsetValue = Number(commentsUrl.searchParams.get("offset") ?? 0);
  const offset = Number.isSafeInteger(offsetValue) && offsetValue >= 0
    ? Math.min(offsetValue, 500)
    : 0;
  const [{ data: author }, { data: commentRows }] = await Promise.all([
    supabase
      .from("profiles")
      .select("username,display_name")
      .eq("id", story.author_id)
      .maybeSingle(),
    supabase
      .from("comments")
        .select("id,body,created_at,updated_at,user_id,parent_id")
      .eq("chapter_id", chapter.id)
      .eq("is_hidden", false)
        .is("parent_id", null)
        .order("created_at", { ascending: false })
        .range(fullComments ? offset : 0, fullComments ? offset + 19 : 2),
  ]);
  const topRows = commentRows ?? [];
  const { data: replyRows } = fullComments && topRows.length
    ? await supabase.from("comments")
        .select("id,body,created_at,updated_at,user_id,parent_id")
        .in("parent_id", topRows.map((comment) => comment.id))
        .eq("is_hidden", false)
        .order("created_at", { ascending: true })
    : { data: [] };
  const allCommentRows = [...topRows, ...(replyRows ?? [])];
  const commentUsers = [
    ...new Set(allCommentRows.map((comment) => comment.user_id)),
  ];
  const { data: commentProfiles } = commentUsers.length
    ? await supabase
        .from("profiles")
        .select("id,username,display_name,role")
        .in("id", commentUsers)
    : { data: [] };
  const names = new Map(
    (commentProfiles ?? []).map((profile) => [profile.id, profile]),
  );
  return NextResponse.json(
    {
      story: {
        id: story.id,
        title: story.title,
        slug: story.slug,
        status: story.status,
      },
      chapter,
      nextNumber: nextChapter?.number ?? null,
      author: author ?? { username: "author", display_name: null },
      comments: topRows.map((comment) => ({
        id: comment.id,
        body: comment.body,
        created_at: comment.created_at,
        updated_at: comment.updated_at,
        user_id: comment.user_id,
        username: names.get(comment.user_id)?.username ?? "reader",
        display_name: names.get(comment.user_id)?.display_name ?? null,
        is_author: comment.user_id === story.author_id,
        replies: (replyRows ?? []).filter((reply) => reply.parent_id === comment.id).map((reply) => ({
          id: reply.id,
          body: reply.body,
          created_at: reply.created_at,
          updated_at: reply.updated_at,
          user_id: reply.user_id,
          username: names.get(reply.user_id)?.username ?? "reader",
          display_name: names.get(reply.user_id)?.display_name ?? null,
          is_author: reply.user_id === story.author_id,
        })),
      })),
      nextOffset: fullComments && topRows.length === 20 && offset < 500
        ? offset + topRows.length
        : null,
    },
    {
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}
