import Link from "next/link";
import { connection } from "next/server";
import { AdminNav } from "@/components/admin/admin-nav";
import { createAdminClient } from "@/lib/supabase/admin";
import { getModeratorContext } from "@/lib/supabase/moderation";

export default async function AdminPage() {
  await connection();
  const current = await getModeratorContext();
  if (!current) return null;
  const admin = createAdminClient();
  const [reports, stories, suspended, users] = await Promise.all([
    admin.from("reports").select("id", { count: "exact", head: true }).eq("status", "pending"),
    admin.from("stories").select("id", { count: "exact", head: true }).eq("is_published", true),
    admin.from("profiles").select("id", { count: "exact", head: true }).gt("suspended_until", new Date().toISOString()),
    admin.from("profiles").select("id", { count: "exact", head: true }),
  ]);
  const metrics = [
    ["Pending reports", reports.count ?? 0, "/admin/reports"],
    ["Published stories", stories.count ?? 0, "/admin/featured"],
    ["Suspended accounts", suspended.count ?? 0, "/admin/users"],
    ["Reader accounts", users.count ?? 0, "/admin/users"],
  ] as const;
  return (
    <main className="page-enter mx-auto max-w-6xl px-4 py-8 sm:py-12">
      <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Moderation</p>
      <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold">Admin desk</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--text-muted)]">Review reports, support readers, and keep the archive safe.</p>
      <AdminNav />
      <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Moderation dashboard counts">
        {metrics.map(([label, count, href]) => (
          <Link key={label} href={href} className="glass-solid rounded-[24px] p-5 hover:border-white/30">
            <p className="text-sm text-[var(--text-muted)]">{label}</p>
            <p className="mt-3 font-[family-name:var(--font-playfair)] text-3xl font-semibold">{Number(count).toLocaleString()}</p>
          </Link>
        ))}
      </section>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/admin/reports" className="min-h-11 rounded-full bg-gradient-to-br from-[var(--primary-from)] to-[var(--primary-to)] px-5 py-3 text-sm font-semibold shadow-[var(--glow-primary)]">Review reports</Link>
        <Link href="/admin/dmca" className="glass inline-flex min-h-11 items-center rounded-full px-5 text-sm">Copyright queue</Link>
      </div>
    </main>
  );
}
