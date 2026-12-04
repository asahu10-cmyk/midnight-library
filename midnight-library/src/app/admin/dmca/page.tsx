import { connection } from "next/server";
import { AdminNav } from "@/components/admin/admin-nav";
import { getModeratorContext } from "@/lib/supabase/moderation";

export default async function DmcaPage() {
  await connection();
  const current = await getModeratorContext();
  if (!current) return null;
  const [{ data: reports }, { data: actions }] = await Promise.all([
    current.admin.from("reports").select("id,target_type,target_id,note,status,created_at,handled_by")
      .eq("reason", "copyright").order("created_at", { ascending: false }).limit(100),
    current.admin.from("moderation_actions").select("id,target_type,target_id,action,note,created_at,moderator_id")
      .in("action", ["unpublish", "delete", "hide"]).order("created_at", { ascending: false }).limit(100),
  ]);
  return (
    <main className="page-enter mx-auto max-w-6xl px-4 py-8 sm:py-12">
      <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Copyright process</p>
      <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold">DMCA log</h1>
      <AdminNav />
      <section className="mt-8">
        <h2 className="font-[family-name:var(--font-playfair)] text-2xl font-semibold">Copyright reports</h2>
        <div className="mt-4 grid gap-3">
          {(reports ?? []).map((report) => (
            <article key={report.id} className="glass-solid rounded-[24px] p-4">
              <p className="text-sm font-medium capitalize">{report.target_type} · {report.status}</p>
              <p className="mt-1 break-all text-xs text-[var(--text-muted)]">Target {report.target_id} · {new Date(report.created_at).toLocaleString()}</p>
              {report.note && <p className="mt-3 whitespace-pre-wrap text-sm text-[var(--text-soft)]">{report.note}</p>}
            </article>
          ))}
          {!reports?.length && <p className="glass-solid rounded-[24px] p-5 text-sm text-[var(--text-muted)]">No copyright reports are on file.</p>}
        </div>
      </section>
      <section className="mt-10">
        <h2 className="font-[family-name:var(--font-playfair)] text-2xl font-semibold">Related enforcement actions</h2>
        <div className="mt-4 grid gap-3">
          {(actions ?? []).map((item) => (
            <article key={item.id} className="glass-solid rounded-[24px] p-4">
              <p className="text-sm font-medium capitalize">{item.action} · {item.target_type}</p>
              <p className="mt-1 break-all text-xs text-[var(--text-muted)]">Target {item.target_id} · {new Date(item.created_at).toLocaleString()}</p>
              {item.note && <p className="mt-2 text-sm text-[var(--text-soft)]">{item.note}</p>}
            </article>
          ))}
          {!actions?.length && <p className="glass-solid rounded-[24px] p-5 text-sm text-[var(--text-muted)]">No related actions have been logged.</p>}
        </div>
      </section>
    </main>
  );
}
