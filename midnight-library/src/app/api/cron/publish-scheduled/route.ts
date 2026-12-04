import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendNewChapterEmails } from "@/lib/email/notifications";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const admin = createAdminClient();
  const now = new Date().toISOString();
  const { data: due, error } = await admin.from("chapters")
    .select("id,story_id")
    .eq("status", "scheduled")
    .lte("scheduled_for", now)
    .limit(250);
  if (error) return NextResponse.json({ error: "Scheduled chapters could not be checked." }, { status: 500 });
  if (!due?.length) return NextResponse.json({ published: 0 });

  const storyIds = [...new Set(due.map(({ story_id }) => story_id))];
  const { data: stories, error: storyError } = await admin.from("stories")
    .select("id,is_published,rights_confirmed,profiles!stories_author_id_fkey(suspended_until)").in("id", storyIds);
  if (storyError) return NextResponse.json({ error: "Story publishing status could not be checked." }, { status: 500 });
  const isSuspended = (story: (typeof stories)[number]) => {
    const profile = Array.isArray(story.profiles) ? story.profiles[0] : story.profiles;
    return Boolean(profile?.suspended_until && Date.parse(profile.suspended_until) > Date.now());
  };
  const publishableStories = new Set((stories ?? [])
    .filter((story) => story.is_published && story.rights_confirmed && !isSuspended(story))
    .map(({ id }) => id));
  let published = 0;
  for (const chapter of due) {
    if (!publishableStories.has(chapter.story_id)) continue;
    const { data, error: updateError } = await admin.from("chapters")
      .update({ status: "published", published_at: now, scheduled_for: null })
      .eq("id", chapter.id)
      .eq("status", "scheduled")
      .select("id")
      .maybeSingle();
    if (updateError) return NextResponse.json({ error: "A scheduled chapter could not be published." }, { status: 500 });
    if (data) {
      published++;
      try {
        await sendNewChapterEmails(chapter.id);
      } catch (emailError) {
        console.error("Scheduled chapter email delivery failed:", emailError instanceof Error ? emailError.message : "unknown error");
      }
    }
  }
  return NextResponse.json({ published });
}
