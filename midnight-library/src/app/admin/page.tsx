import { AppShell } from "@/components/layout/app-shell";
import { EmptyState } from "@/components/glass/primitives";

export default function AdminPage() {
  return (
    <AppShell>
      <main className="page-enter mx-auto max-w-5xl px-4 py-10">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Moderation</p>
        <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold">Reports</h1>
        <div className="mt-8"><EmptyState title="No reports awaiting review" description="The moderation queue is clear." action={null} /></div>
      </main>
    </AppShell>
  );
}
