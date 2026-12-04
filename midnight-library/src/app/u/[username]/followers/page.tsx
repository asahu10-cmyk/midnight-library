import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import { Avatar, GlassCard, SectionLabel } from "@/components/glass/primitives";
import { getCurrentUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

type Props = { params: Promise<{ username: string }> };

export const instant = false;

export default async function FollowersPage({ params }: Props) {
  await connection();
  const { username } = await params;
  const [{ data: target }, current] = await Promise.all([
    (await createClient()).from("profiles")
      .select("id,username,display_name")
      .eq("username", username)
      .maybeSingle(),
    getCurrentUser(),
  ]);
  if (!target) notFound();

  const supabase = await createClient();
  const { data: follows } = await supabase.from("follows")
    .select("follower_id,created_at")
    .eq("followee_id", target.id)
    .order("created_at", { ascending: false })
    .limit(500);
  const followerIds = [...new Set((follows ?? []).map((follow) => follow.follower_id))];
  const { data: profiles } = followerIds.length
    ? await supabase.from("profiles")
      .select("id,username,display_name,avatar_url,bio")
      .in("id", followerIds)
    : { data: [] };
  const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));

  return (
    <AppShell>
      <main className="page-enter mx-auto max-w-3xl px-4 py-10 sm:py-12">
        <Link href={`/u/${target.username}`} className="text-sm text-[var(--text-muted)] hover:underline">Back to @{target.username}</Link>
        <header className="mt-4">
          <SectionLabel>Community</SectionLabel>
          <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold">Followers</h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">Readers following {target.display_name || target.username}.</p>
        </header>
        {followerIds.length ? (
          <ul className="mt-7 space-y-3">
            {followerIds.map((id) => {
              const profile = profileById.get(id);
              if (!profile) return null;
              return (
                <li key={profile.id}>
                  <Link href={`/u/${profile.username}`} className="glass-solid flex min-h-20 items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[var(--gold)]">
                    <Avatar name={profile.display_name || profile.username} src={profile.avatar_url ?? undefined} />
                    <span className="min-w-0 flex-1">
                      <strong className="block truncate">{profile.display_name || profile.username}</strong>
                      <span className="block text-sm text-[var(--text-muted)]">@{profile.username}</span>
                      {profile.bio && <span className="mt-1 block line-clamp-1 text-xs text-[var(--text-muted)]">{profile.bio}</span>}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">{current?.user.id === profile.id ? "You" : "Reader"}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <GlassCard className="mt-7 p-6 text-sm text-[var(--text-muted)]">No one is following this reader yet.</GlassCard>
        )}
      </main>
    </AppShell>
  );
}
