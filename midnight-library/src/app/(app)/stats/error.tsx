"use client";

import { AppShell } from "@/components/layout/app-shell";

export default function StatsError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <AppShell>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <section className="glass p-7 text-center sm:p-10" role="alert">
          <p className="text-[11px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
            Reading chronicle
          </p>
          <h1 className="mt-3 font-[family-name:var(--font-playfair)] text-3xl font-semibold">
            Your pages are out of reach
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-[var(--text-muted)]">
            Your reading stats could not be loaded just now. Try again in a
            moment.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-6 min-h-11 rounded-full border border-white/40 bg-[linear-gradient(135deg,var(--primary-from),var(--primary-to))] px-5 text-sm font-semibold text-white shadow-[var(--glow-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]"
          >
            Try again
          </button>
        </section>
      </main>
    </AppShell>
  );
}
