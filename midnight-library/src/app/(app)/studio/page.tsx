import { AppShell } from "@/components/layout/app-shell";
import { EmptyState } from "@/components/glass/primitives";

export default function StudioPage() {
  return (
    <AppShell>
      <main className="page-enter mx-auto max-w-5xl px-4 py-10">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Writer studio</p>
        <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold">Your stories</h1>
        <div className="mt-8"><EmptyState title="No stories yet" description="Story creation opens after writer setup." action={null} /></div>
      </main>
    </AppShell>
  );
}
