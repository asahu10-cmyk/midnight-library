import { notFound } from "next/navigation";
import { AdminNav } from "@/components/admin/admin-nav";
import { AppShell } from "@/components/layout/app-shell";

export default function AdminDesignPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <AppShell mobileNavMode="flow">
    <main className="page-enter mx-auto max-w-6xl px-4 py-8 sm:py-12">
      <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Design preview · no report data</p>
      <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold">Moderation desk</h1>
      <AdminNav />
      <section className="mt-8 grid gap-4 sm:grid-cols-3">
        {[["Pending reports", "0"], ["Suspended accounts", "0"], ["Featured stories", "0"]].map(([label, count]) => (
          <div key={label} className="glass-solid rounded-[24px] p-5"><p className="text-sm text-[var(--text-muted)]">{label}</p><p className="mt-2 font-[family-name:var(--font-playfair)] text-3xl font-semibold">{count}</p></div>
        ))}
      </section>
      <section className="mt-8">
        <h2 className="font-[family-name:var(--font-playfair)] text-2xl font-semibold">Reports queue</h2>
        <article className="glass-solid mt-4 rounded-[24px] p-5 sm:p-6">
          <div className="flex flex-wrap justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">Story · Copyright concern</p>
              <h3 className="mt-2 font-[family-name:var(--font-playfair)] text-xl font-semibold">A map of the midnight sea</h3>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--text-soft)]">A short preview of the reported work appears here so a moderator can assess context before taking action.</p>
            </div>
            <span className="text-xs text-[var(--text-muted)]">Design-only example</span>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_1.5fr_auto] sm:items-end">
            <label className="grid gap-2 text-sm">Action<select disabled className="glass-input"><option>Dismiss report</option></select></label>
            <label className="grid gap-2 text-sm">Suspension days<input disabled type="number" value="7" readOnly className="glass-input" /></label>
            <label className="grid gap-2 text-sm">Moderator note<input disabled className="glass-input" /></label>
            <button disabled className="min-h-11 rounded-full bg-white/10 px-4 text-sm">Apply action</button>
          </div>
        </article>
      </section>
    </main>
    </AppShell>
  );
}
