import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import { EmptyState, SectionLabel } from "@/components/glass/primitives";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/lib/actions/social";
import { getCurrentUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

type NotificationRow = {
  id: string;
  type: "new_chapter" | "comment_reply" | "chapter_comment" | "new_follower" | "story_follow" | "moderation";
  actor_id: string | null;
  story_id: string | null;
  chapter_id: string | null;
  message: string | null;
  read_at: string | null;
  created_at: string;
};

export const instant = false;

export default async function NotificationsPage() {
  await connection();
  const current = await getCurrentUser();
  if (!current) redirect("/login");
  const supabase = await createClient();
  const { data: notifications } = await supabase.from("notifications")
    .select("id,type,actor_id,story_id,chapter_id,message,read_at,created_at")
    .eq("user_id", current.user.id)
    .order("created_at", { ascending: false })
    .limit(50);
  const rows = (notifications ?? []) as NotificationRow[];
  const actorIds = [...new Set(rows.flatMap((row) => row.actor_id ? [row.actor_id] : []))];
  const storyIds = [...new Set(rows.flatMap((row) => row.story_id ? [row.story_id] : []))];
  const chapterIds = [...new Set(rows.flatMap((row) => row.chapter_id ? [row.chapter_id] : []))];
  const [{ data: actors }, { data: stories }, { data: chapters }] = await Promise.all([
    actorIds.length ? supabase.from("profiles").select("id,username,display_name").in("id", actorIds) : Promise.resolve({ data: [] }),
    storyIds.length ? supabase.from("stories").select("id,title,slug").in("id", storyIds) : Promise.resolve({ data: [] }),
    chapterIds.length ? supabase.from("chapters").select("id,number,title").in("id", chapterIds) : Promise.resolve({ data: [] }),
  ]);
  const actorById = new Map((actors ?? []).map((actor) => [actor.id, actor]));
  const storyById = new Map((stories ?? []).map((story) => [story.id, story]));
  const chapterById = new Map((chapters ?? []).map((chapter) => [chapter.id, chapter]));

  function content(row: NotificationRow) {
    const actor = row.actor_id ? actorById.get(row.actor_id) : null;
    const story = row.story_id ? storyById.get(row.story_id) : null;
    const chapter = row.chapter_id ? chapterById.get(row.chapter_id) : null;
    const actorName = actor?.display_name || actor?.username || "A reader";
    if (row.type === "new_follower") {
      return { title: "A new reader is following you", detail: actorName, href: actor ? `/u/${actor.username}` : "/notifications" };
    }
    if (row.type === "new_chapter") {
      return { title: "A new chapter is waiting", detail: story?.title ?? "A story you follow", href: story && chapter ? `/read/${story.slug}/${chapter.number}` : "/library" };
    }
    if (row.type === "comment_reply") {
      return { title: "A reader replied to your comment", detail: `${actorName} · ${story?.title ?? "Chapter conversation"}`, href: story && chapter ? `/read/${story.slug}/${chapter.number}` : "/notifications" };
    }
    if (row.type === "chapter_comment") {
      return { title: "A reader commented on your chapter", detail: `${actorName} · ${chapter?.title ?? story?.title ?? "Your story"}`, href: story && chapter ? `/read/${story.slug}/${chapter.number}` : "/notifications" };
    }
    if (row.type === "story_follow") {
      return { title: "A reader followed your story", detail: actorName, href: story ? `/story/${story.slug}` : "/notifications" };
    }
    return { title: "Account update", detail: row.message ?? "There is an update for your account.", href: "/settings" };
  }

  return (
    <AppShell>
      <main className="page-enter mx-auto max-w-3xl px-4 py-10 sm:py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <header>
            <SectionLabel>Chronicle</SectionLabel>
            <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold">Notifications</h1>
            <p className="mt-2 text-sm text-[var(--text-muted)]">Story updates and conversations from your reading room.</p>
          </header>
          {rows.some((row) => !row.read_at) && (
            <form action={markAllNotificationsReadAction}>
              <button type="submit" className="min-h-11 rounded-full border border-[var(--glass-border)] px-4 text-sm font-medium transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[var(--gold)]">Mark all as read</button>
            </form>
          )}
        </div>
        {rows.length ? (
          <ol className="mt-8 space-y-3">
            {rows.map((row) => {
              const item = content(row);
              return (
                <li key={row.id} className={`glass-solid flex items-start gap-3 p-4 sm:p-5 ${row.read_at ? "opacity-75" : "border-[var(--violet)]/50"}`}>
                  <span className={`mt-2 size-2 shrink-0 rounded-full ${row.read_at ? "bg-transparent" : "bg-[var(--violet)] shadow-[0_0_12px_var(--violet)]"}`} aria-label={row.read_at ? "Read" : "Unread"} />
                  <div className="min-w-0 flex-1">
                    <Link href={item.href} className="font-medium text-[var(--text-soft)] hover:underline focus-visible:outline-2 focus-visible:outline-[var(--gold)]">{item.title}</Link>
                    <p className="mt-1 break-words text-sm text-[var(--text-muted)]">{item.detail}</p>
                    <time className="mt-2 block text-xs text-[var(--text-muted)]" dateTime={row.created_at}>{new Date(row.created_at).toLocaleString()}</time>
                  </div>
                  {!row.read_at && (
                    <form action={markNotificationReadAction.bind(null, row.id)}>
                      <button type="submit" className="min-h-11 rounded-full px-3 text-xs font-medium text-[var(--text-muted)] hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[var(--gold)]">Mark read</button>
                    </form>
                  )}
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="mt-8"><EmptyState title="No new whispers" description="Chapter updates, replies, and new followers will appear here." action={<Link href="/browse" className="inline-flex min-h-11 items-center rounded-full bg-gradient-to-br from-[var(--primary-from)] to-[var(--primary-to)] px-5 font-semibold text-white shadow-[var(--glow-primary)]">Explore stories</Link>} /></div>
        )}
      </main>
    </AppShell>
  );
}
