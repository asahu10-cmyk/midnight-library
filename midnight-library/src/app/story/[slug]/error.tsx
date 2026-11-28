"use client";

import { AppShell } from "@/components/layout/app-shell";

export default function StoryError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <AppShell>
      <main className="mx-auto max-w-3xl px-4 py-12">
        <section className="glass p-7 text-center sm:p-10">
          <p className="text-xs uppercase tracking-[.2em] text-[var(--text-muted)]">A page turned unexpectedly</p>
          <h1 className="mt-3 font-[family-name:var(--font-playfair)] text-3xl font-semibold">This story could not load</h1>
          <p className="mt-3 text-sm text-[var(--text-muted)]">Your place is safe. Check your connection and try again.</p>
          <button onClick={reset} className="mt-6 min-h-11 rounded-full bg-[linear-gradient(135deg,var(--primary-from),var(--primary-to))] px-5 text-sm font-semibold shadow-[var(--glow-primary)]">
            Try again
          </button>
        </section>
      </main>
    </AppShell>
  );
}
