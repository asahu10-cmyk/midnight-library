import { connection } from "next/server";
import { AdminActionForm } from "@/components/admin/action-form";
import { AdminNav } from "@/components/admin/admin-nav";
import { setUserRoleAction, setUserSuspensionAction } from "@/lib/actions/moderation";
import { getModeratorContext } from "@/lib/supabase/moderation";

type Props = { searchParams: Promise<{ q?: string }> };

export default async function AdminUsersPage({ searchParams }: Props) {
  await connection();
  const [current, params] = await Promise.all([getModeratorContext(), searchParams]);
  if (!current) return null;
  const term = (params.q ?? "").trim().replace(/[\\%_,().]/g, "").slice(0, 60);
  let query = current.admin.from("profiles")
    .select("id,username,display_name,role,suspended_until,created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (term) query = query.or(`username.ilike.%${term}%,display_name.ilike.%${term}%`);
  const [{ data: users }, { data: suspendedProfiles }] = await Promise.all([
    query,
    current.admin.from("profiles").select("id").gt("suspended_until", new Date().toISOString()),
  ]);
  const suspendedIds = new Set((suspendedProfiles ?? []).map(({ id }) => id));
  return (
    <main className="page-enter mx-auto max-w-6xl px-4 py-8 sm:py-12">
      <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Reader accounts</p>
      <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold">Users</h1>
      <AdminNav />
      <form className="glass-solid mt-8 flex flex-wrap gap-3 rounded-[24px] p-4" role="search">
        <label htmlFor="user-search" className="sr-only">Search by username or display name</label>
        <input id="user-search" name="q" defaultValue={term} maxLength={60} placeholder="Username or display name" className="glass-input min-w-0 flex-1" />
        <button className="min-h-11 rounded-full bg-white/10 px-5 text-sm">Search</button>
      </form>
      <section className="mt-6 grid gap-4" aria-label="User results">
        {(users ?? []).map((person) => {
          const suspended = suspendedIds.has(person.id);
          return (
            <article key={person.id} className="glass-solid grid min-w-0 gap-4 rounded-[24px] p-5 lg:grid-cols-[minmax(0,1fr)_minmax(220px,.7fr)_minmax(220px,.7fr)] lg:items-center">
              <div className="min-w-0">
                <h2 className="break-words font-[family-name:var(--font-playfair)] text-xl font-semibold">{person.display_name || person.username}</h2>
                <p className="mt-1 break-all text-sm text-[var(--text-muted)]">@{person.username} · {person.role}</p>
                <p className={`mt-2 text-xs ${suspended ? "text-rose-200" : "text-[var(--text-muted)]"}`}>
                  {suspended ? `Suspended until ${new Date(person.suspended_until!).toLocaleDateString()}` : "Active"}
                </p>
              </div>
              {current.role === "admin" && (
                <AdminActionForm action={setUserRoleAction} buttonLabel="Save role">
                  <input type="hidden" name="userId" value={person.id} />
                  <label className="grid gap-2 text-sm">Role
                    <select name="role" defaultValue={person.role} className="glass-input">
                      <option value="reader">Reader</option><option value="writer">Writer</option><option value="moderator">Moderator</option><option value="admin">Admin</option>
                    </select>
                  </label>
                </AdminActionForm>
              )}
              <AdminActionForm action={setUserSuspensionAction} buttonLabel={suspended ? "Lift / set suspension" : "Suspend user"}>
                <input type="hidden" name="userId" value={person.id} />
                <label className="grid gap-2 text-sm">Days (0 lifts suspension)
                  <input name="days" type="number" min="0" max="365" defaultValue={suspended ? "0" : "7"} className="glass-input" />
                </label>
              </AdminActionForm>
            </article>
          );
        })}
        {!users?.length && <p className="glass-solid rounded-[24px] p-6 text-sm text-[var(--text-muted)]">No matching users.</p>}
      </section>
    </main>
  );
}
