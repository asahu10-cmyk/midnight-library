import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import {
  Avatar,
  BookCard,
  Chip,
  EmptyState,
  GlassCard,
  GlassInput,
  GlassTextarea,
  GlowButton,
  ProgressBar,
  ProgressRing,
  QuoteBlock,
  SectionLabel,
  Skeleton,
} from "@/components/glass/primitives";

export default function DesignPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <AppShell>
      <main className="page-enter mx-auto max-w-6xl px-4 py-8">
        <SectionLabel>Midnight Library / primitives</SectionLabel>
        <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold">Liquid glass system</h1>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <GlassCard className="p-6">
            <SectionLabel>Actions</SectionLabel>
            <div className="mt-4 flex flex-wrap gap-3">
              <GlowButton>Primary</GlowButton>
              <GlowButton variant="glass">Glass</GlowButton>
              <GlowButton variant="ghost">Ghost</GlowButton>
              <GlowButton disabled>Disabled</GlowButton>
              <GlowButton loading>Loading</GlowButton>
            </div>
          </GlassCard>

          <GlassCard className="p-6">
            <SectionLabel>Chips and avatars</SectionLabel>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Chip active>Reading</Chip>
              <Chip>Fantasy</Chip>
              <Avatar name="Midnight Reader" />
            </div>
          </GlassCard>

          <GlassCard className="p-6">
            <SectionLabel>Progress</SectionLabel>
            <div className="mt-4 flex items-center gap-6">
              <ProgressRing value={72} />
              <div className="flex-1"><ProgressBar value={64} label="Chapter progress" /></div>
            </div>
          </GlassCard>

          <GlassCard className="p-6">
            <SectionLabel>Inputs</SectionLabel>
            <div className="mt-4 grid gap-3">
              <label><span className="sr-only">Title</span><GlassInput placeholder="Story title" /></label>
              <GlassTextarea placeholder="Write a chapter..." />
            </div>
          </GlassCard>

          <GlassCard className="p-6">
            <SectionLabel>Book cards</SectionLabel>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <BookCard title="The Starless Sea" author="Erin Morgenstern" />
              <BookCard title="Velvet Horizon" author="M. Vale" />
            </div>
          </GlassCard>

          <GlassCard className="p-6">
            <SectionLabel>Content</SectionLabel>
            <QuoteBlock>The night remembers every page you turn.</QuoteBlock>
          </GlassCard>

          <GlassCard className="p-6">
            <SectionLabel>Loading</SectionLabel>
            <div className="mt-4 space-y-3">
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-28 w-full" />
            </div>
          </GlassCard>

          <EmptyState
            title="Nothing on this shelf"
            description="Explore the library to begin a new chronicle."
            action={<GlowButton href="/browse">Explore stories</GlowButton>}
          />
        </div>
      </main>
    </AppShell>
  );
}
