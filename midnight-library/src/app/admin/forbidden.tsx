export default function Forbidden() {
  return (
    <main className="mx-auto max-w-xl px-4 py-20 text-center">
      <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">403 · Restricted</p>
      <h1 className="mt-3 font-[family-name:var(--font-playfair)] text-3xl font-semibold">This room is for moderators</h1>
      <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">Your account does not have permission to access moderation tools.</p>
    </main>
  );
}
