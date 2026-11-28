"use client";

import { useActionState } from "react";
import { GlowButton, GlassCard, GlassInput, GlassTextarea } from "@/components/glass/primitives";
import { saveStoryAction, type StudioActionState } from "@/lib/actions/studio";
import { CoverUpload } from "@/components/studio/cover-upload";

type Genre = { id: number; slug: string; name: string };
type Story = {
  id: string;
  title: string;
  blurb: string | null;
  cover_url: string | null;
  language: string;
  status: "ongoing" | "completed" | "hiatus";
  maturity: "everyone" | "teen" | "mature";
  tags: string[];
};

export function StoryForm({
  userId,
  genres,
  story,
  selectedGenres,
}: {
  userId: string;
  genres: Genre[];
  story?: Story;
  selectedGenres: number[];
}) {
  const [state, action, pending] = useActionState<StudioActionState, FormData>(saveStoryAction, {});
  return (
    <form action={action} className="space-y-5">
      {story && <input type="hidden" name="id" value={story.id} />}
      <GlassCard className="space-y-5 p-5 sm:p-7">
        <div>
          <label htmlFor="story-title" className="mb-2 block text-sm font-semibold">Title</label>
          <GlassInput id="story-title" name="title" required maxLength={120} defaultValue={story?.title} placeholder="A name readers will remember" />
          <p className="mt-2 text-xs text-[var(--text-muted)]">Your unique story address is generated from this title.</p>
        </div>
        <div>
          <label htmlFor="story-blurb" className="mb-2 block text-sm font-semibold">Blurb</label>
          <GlassTextarea id="story-blurb" name="blurb" rows={5} maxLength={2000} defaultValue={story?.blurb ?? ""} placeholder="Introduce the world, the promise, and the question readers will follow." />
        </div>
        <div>
          <span className="mb-2 block text-sm font-semibold">Cover</span>
          <CoverUpload userId={userId} initialUrl={story?.cover_url ?? ""} />
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Genres <span className="text-[var(--text-muted)]">(choose 1–3)</span></legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {genres.map((genre) => (
              <label key={genre.id} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-3 text-sm hover:bg-white/[0.08]">
                <input type="checkbox" name="genres" value={genre.id} defaultChecked={selectedGenres.includes(genre.id)} className="accent-violet-400" />
                {genre.name}
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor="story-tags" className="mb-2 block text-sm font-semibold">Tags <span className="text-[var(--text-muted)]">(up to 15)</span></label>
          <GlassInput id="story-tags" name="tags" list="story-tag-suggestions" defaultValue={story?.tags.join(", ") ?? ""} placeholder="found family, slow burn, mystery" />
          <datalist id="story-tag-suggestions">
            {["found family", "slow burn", "magic academy", "coming of age", "enemies to lovers", "portal fantasy", "cozy", "mystery"].map((tag) => <option key={tag} value={tag} />)}
          </datalist>
          <p className="mt-2 text-xs text-[var(--text-muted)]">Separate tags with commas. Readers can use them to find your story.</p>
        </div>
      </GlassCard>
      <GlassCard className="grid gap-4 p-5 sm:grid-cols-2 sm:p-7">
        <div>
          <label htmlFor="story-language" className="mb-2 block text-sm font-semibold">Language</label>
          <select id="story-language" name="language" defaultValue={story?.language ?? "en"} className="glass-input min-h-12 w-full rounded-2xl px-4">
            <option value="en">English</option>
            <option value="es">Spanish</option>
            <option value="fr">French</option>
            <option value="de">German</option>
            <option value="ja">Japanese</option>
            <option value="pt">Portuguese</option>
          </select>
        </div>
        <div>
          <label htmlFor="story-status" className="mb-2 block text-sm font-semibold">Series status</label>
          <select id="story-status" name="status" defaultValue={story?.status ?? "ongoing"} className="glass-input min-h-12 w-full rounded-2xl px-4">
            <option value="ongoing">Ongoing</option><option value="completed">Completed</option><option value="hiatus">On hiatus</option>
          </select>
        </div>
        <div>
          <label htmlFor="story-maturity" className="mb-2 block text-sm font-semibold">Maturity</label>
          <select id="story-maturity" name="maturity" defaultValue={story?.maturity ?? "everyone"} className="glass-input min-h-12 w-full rounded-2xl px-4">
            <option value="everyone">Everyone</option><option value="teen">Teen</option><option value="mature">Mature (18+)</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[var(--glass-border)] bg-white/[0.04] p-4 text-sm leading-6">
            <input type="checkbox" name="rightsConfirmed" required defaultChecked={Boolean(story)} className="mt-1 accent-violet-400" />
            <span>I confirm that this is my original work, or that I have the rights needed to publish it. I will not upload work without permission.</span>
          </label>
        </div>
      </GlassCard>
      {state.error && <p role="alert" className="rounded-2xl border border-red-300/30 bg-red-950/30 p-4 text-sm text-red-100">{state.error}</p>}
      {state.success && <p role="status" className="text-sm text-[var(--text-soft)]">{state.success}</p>}
      <div className="flex flex-wrap gap-3">
        <GlowButton type="submit" disabled={pending}>{pending ? "Saving…" : story ? "Save story" : "Create story"}</GlowButton>
        <a href="/studio" className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-5 text-sm hover:bg-white/10">Cancel</a>
      </div>
    </form>
  );
}
