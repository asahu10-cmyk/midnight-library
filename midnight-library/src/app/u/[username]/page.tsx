import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import { Avatar, BookCover, GlassCard, SectionLabel } from "@/components/glass/primitives";
import { FollowButton, ReportProfile } from "@/components/profile/profile-actions";
import { getCurrentUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

type Props = { params: Promise<{ username: string }> };

export const instant = false;

async function findProfile(username: string) {
  const supabase = await createClient();
  return supabase
    .from("profiles")
    .select("id,username,display_name,avatar_url,bio,follower_count")
    .eq("username", username)
    .maybeSingle();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const { data: profile } = await findProfile(username);
  if (!profile) return { title: "Reader not found | Midnight Library" };
  return {
    title: `${profile.display_name || profile.username} | Midnight Library`,
    description: profile.bio || `Read stories and follow ${profile.display_name || profile.username} on Midnight Library.`,
  };
}

export default async function PublicProfilePage({ params }: Props) {
  const { username } = await params;
  return (
    <AppShell>
      <Suspense fallback={<main className="mx-auto max-w-5xl px-4 py-10"><GlassCard className="h-56" /></main>}>
        <PublicProfileContent username={username} />
      </Suspense>
    </AppShell>
  );
}

async function PublicProfileContent({ username }: { username: string }) {
  await connection();
  const [{ data: profile }, current] = await Promise.all([
    findProfile(username),
    getCurrentUser(),
  ]);
  if (!profile) notFound();

  const supabase = await createClient();
  const birthdate = current?.profile?.birthdate
    ? new Date(`${current.profile.birthdate}T00:00:00Z`)
    : null;
  const today = new Date();
  let viewerAge = birthdate ? today.getUTCFullYear() - birthdate.getUTCFullYear() : 0;
  if (birthdate && (
    today.getUTCMonth() < birthdate.getUTCMonth() ||
    (today.getUTCMonth() === birthdate.getUTCMonth() && today.getUTCDate() < birthdate.getUTCDate())
  )) viewerAge--;
  const viewerCanReadMature = Boolean(current?.profile?.show_mature && viewerAge >= 18);
  const { data: stories } = await supabase
    .from("stories")
    .select("id,title,slug,blurb,cover_url,status,maturity,updated_at,word_count")
    .eq("author_id", profile.id)
    .eq("is_published", true)
    .order("updated_at", { ascending: false });
  const visibleStories = (stories ?? []).filter(
    (story) => story.maturity !== "mature" || viewerCanReadMature,
  );
  const { data: follow } = current?.user.id !== profile.id && current?.user
    ? await supabase.from("follows")
      .select("follower_id")
      .eq("follower_id", current.user.id)
      .eq("followee_id", profile.id)
      .maybeSingle()
    : { data: null };
  const displayName = profile.display_name || profile.username;

  return (
      <main className="page-enter mx-auto max-w-5xl px-4 py-8 sm:py-12">
        <GlassCard className="p-5 sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <Avatar name={displayName} src={profile.avatar_url ?? undefined} />
            <div className="min-w-0 flex-1">
              <SectionLabel>Reader profile</SectionLabel>
              <h1 className="mt-2 break-words font-[family-name:var(--font-playfair)] text-3xl font-semibold sm:text-4xl">{displayName}</h1>
              <p className="mt-1 text-sm text-[var(--text-muted)]">@{profile.username}</p>
              {profile.bio && <p className="mt-4 max-w-2xl whitespace-pre-wrap text-sm leading-6 text-[var(--text-soft)]">{profile.bio}</p>}
              <Link href={`/u/${profile.username}/followers`} className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm text-[var(--text-muted)] hover:text-[var(--text-soft)] hover:underline">
                <span className="font-semibold text-[var(--text-soft)]">{profile.follower_count.toLocaleString()}</span>
                {profile.follower_count === 1 ? "follower" : "followers"}
              </Link>
            </div>
            {current?.user.id !== profile.id && (
              <FollowButton
                targetId={profile.id}
                initialFollowing={Boolean(follow)}
                followerCount={profile.follower_count}
                signedIn={Boolean(current)}
              />
            )}
          </div>
          <ReportProfile targetId={profile.id} signedIn={Boolean(current && current.user.id !== profile.id)} />
        </GlassCard>

        {visibleStories.length > 0 && (
          <>
            <div className="mt-10 border-b border-white/10" role="tablist" aria-label="Profile sections">
              <button
                id="profile-stories-tab"
                type="button"
                role="tab"
                aria-selected="true"
                aria-controls="profile-stories-panel"
                className="min-h-11 border-b-2 border-[var(--violet)] px-4 font-medium shadow-[0_8px_24px_rgba(124,77,255,.3)]"
              >
                Stories
              </button>
            </div>
            <section className="mt-5" id="profile-stories-panel" role="tabpanel" aria-labelledby="profile-stories-tab">
              <div className="mb-5 flex items-end justify-between gap-4">
                <div>
                  <SectionLabel>Published writing</SectionLabel>
                  <h2 id="profile-stories" className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-semibold">Stories</h2>
                </div>
                <span className="text-sm text-[var(--text-muted)]">{visibleStories.length} {visibleStories.length === 1 ? "story" : "stories"}</span>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {visibleStories.map((story) => (
                  <article key={story.id} className="glass-solid min-w-0 p-3 sm:p-4">
                    <BookCover title={story.title} className="max-h-64" />
                    <h3 className="mt-3 line-clamp-2 font-[family-name:var(--font-playfair)] text-lg font-semibold">{story.title}</h3>
                    {story.blurb && <p className="mt-2 line-clamp-3 text-xs leading-5 text-[var(--text-muted)]">{story.blurb}</p>}
                    <p className="mt-3 text-xs capitalize text-[var(--text-muted)]">{story.status} · {new Intl.NumberFormat().format(story.word_count)} words</p>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
  );
}
