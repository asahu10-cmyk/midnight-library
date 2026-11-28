import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import { LibraryView } from "@/components/library/library-view";
import { getLibraryItems } from "@/lib/queries/library";
import { getCurrentUser } from "@/lib/supabase/auth";

export default async function LibraryPage() {
  await connection();
  const current = await getCurrentUser();
  if (!current) redirect("/login?next=%2Flibrary");
  const items = await getLibraryItems(current.user.id);

  return (
    <AppShell>
      <main className="page-enter mx-auto max-w-6xl px-4 py-8 sm:py-10">
        <p className="text-[11px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
          Your library
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold sm:text-5xl">
          Reading Room
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--text-muted)]">
          Every chapter, shelf, and saved place travels with you.
        </p>
        <div className="mt-7 sm:mt-9">
          <LibraryView items={items} />
        </div>
      </main>
    </AppShell>
  );
}
