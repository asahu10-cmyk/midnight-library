import { connection } from "next/server";
import Link from "next/link";
import { AdminActionForm } from "@/components/admin/action-form";
import { AdminNav } from "@/components/admin/admin-nav";
import { reviewReportAction } from "@/lib/actions/moderation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getModeratorContext } from "@/lib/supabase/moderation";

type Report = {
  id: string;
  target_type: "story" | "chapter" | "comment" | "profile";
  target_id: string;
  reason: string;
  note: string | null;
  created_at: string;
  reporter_id: string;
};

async function targetPreview(admin: ReturnType<typeof createAdminClient>, report: Report) {
  if (report.target_type === "story") {
    const { data } = await admin.from("stories").select("id,title,slug,author_id,blurb").eq("id", report.target_id).maybeSingle();
    return data ? { title: data.title, detail: data.blurb ?? "Story report", authorId: data.author_id, href: `/story/${data.slug}` } : null;
  }
  if (report.target_type === "chapter") {
    const { data: chapter } = await admin.from("chapters").select("id,title,number,story_id").eq("id", report.target_id).maybeSingle();
    if (!chapter) return null;
    const { data: story } = await admin.from("stories").select("title,slug,author_id").eq("id", chapter.story_id).maybeSingle();
    return { title: `${story?.title ?? "Story"} · Chapter ${chapter.number}`, detail: chapter.title, authorId: story?.author_id ?? "", href: story ? `/story/${story.slug}` : null };
  }
  if (report.target_type === "comment") {
    const { data: comment } = await admin.from("comments").select("id,body,user_id,chapter_id").eq("id", report.target_id).maybeSingle();
    if (!comment) return null;
    const { data: chapter } = await admin.from("chapters").select("number,story_id").eq("id", comment.chapter_id).maybeSingle();
    const { data: story } = chapter
      ? await admin.from("stories").select("title,slug,author_id").eq("id", chapter.story_id).maybeSingle()
      : { data: null };
    return { title: story?.title ? `${story.title} · Chapter ${chapter?.number}` : "Comment", detail: comment.body, authorId: story?.author_id ?? comment.user_id, href: story ? `/story/${story.slug}` : null };
  }
  const { data: profile } = await admin.from("profiles").select("id,username,display_name").eq("id", report.target_id).maybeSingle();
  return profile ? { title: profile.display_name || `@${profile.username}`, detail: `Profile · @${profile.username}`, authorId: profile.id, href: `/u/${profile.username}` } : null;
}

export default async function ReportsPage() {
  await connection();
  const current = await getModeratorContext();
  if (!current) return null;
  const { data: rows } = await current.admin.from("reports")
    .select("id,target_type,target_id,reason,note,created_at,reporter_id")
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(100);
  const reports = (rows ?? []) as Report[];
  const items = await Promise.all(reports.map(async (report) => ({
    report,
    preview: await targetPreview(current.admin, report),
  })));
  return (
    <main className="page-enter mx-auto max-w-6xl px-4 py-8 sm:py-12">
      <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Moderation queue</p>
      <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold">Reports</h1>
      <p className="mt-2 text-sm text-[var(--text-muted)]">{reports.length} pending {reports.length === 1 ? "report" : "reports"}</p>
      <AdminNav />
      {items.length ? (
        <section className="mt-8 grid gap-4" aria-label="Pending reports">
          {items.map(({ report, preview }) => (
            <article key={report.id} className="glass-solid rounded-[24px] p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">{report.target_type} · {report.reason.replaceAll("_", " ")}</p>
                  <h2 className="mt-2 break-words font-[family-name:var(--font-playfair)] text-xl font-semibold">{preview?.title ?? "Reported content is unavailable"}</h2>
                  {preview?.href && <Link className="mt-1 inline-flex min-h-10 items-center text-sm text-[var(--text-muted)] underline underline-offset-4" href={preview.href}>Open target</Link>}
                  {preview && <p className="mt-2 max-h-32 overflow-auto whitespace-pre-wrap break-words text-sm leading-6 text-[var(--text-soft)]">{preview.detail}</p>}
                  {report.note && <p className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-[var(--text-muted)]">Reporter note: {report.note}</p>}
                </div>
                <time className="text-xs text-[var(--text-muted)]" dateTime={report.created_at}>{new Date(report.created_at).toLocaleString()}</time>
              </div>
              <AdminActionForm action={reviewReportAction} buttonLabel="Apply action" className="mt-5 grid gap-3 sm:grid-cols-[minmax(160px,.7fr)_minmax(160px,.7fr)_minmax(160px,1fr)_auto] sm:items-end">
                <input type="hidden" name="reportId" value={report.id} />
                <label className="grid gap-2 text-sm">Action
                  <select name="action" defaultValue="dismiss" className="glass-input">
                    <option value="dismiss">Dismiss report</option>
                    {report.target_type !== "profile" && <option value="hide">Hide content</option>}
                    {report.target_type !== "profile" && preview?.href && <option value="unpublish">Unpublish story</option>}
                    {report.target_type !== "profile" && <option value="delete">Delete content</option>}
                    <option value="warn">Warn author</option>
                    <option value="suspend">Suspend author</option>
                  </select>
                </label>
                <label className="grid gap-2 text-sm">Suspension days
                  <input name="suspendDays" type="number" min="1" max="365" defaultValue="7" className="glass-input" />
                </label>
                <label className="grid gap-2 text-sm sm:col-span-2">Moderator note (optional)
                  <input name="note" maxLength={1000} className="glass-input" />
                </label>
              </AdminActionForm>
            </article>
          ))}
        </section>
      ) : (
        <section className="glass-solid mt-8 rounded-[24px] p-8 text-center">
          <h2 className="font-[family-name:var(--font-playfair)] text-2xl font-semibold">No reports awaiting review</h2>
          <p className="mt-2 text-sm text-[var(--text-muted)]">The moderation queue is clear.</p>
        </section>
      )}
    </main>
  );
}
