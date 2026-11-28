import { AppShell } from "@/components/layout/app-shell";
import { EmptyState } from "@/components/glass/primitives";

export default function NotificationsPage() {
  return (
    <AppShell>
      <main className="page-enter mx-auto max-w-3xl px-4 py-10">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Chronicle</p>
        <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold">Notifications</h1>
        <div className="mt-8"><EmptyState title="No new whispers" description="Chapter updates and replies will appear here." action={null} /></div>
      </main>
    </AppShell>
  );
}
