import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { StatsDashboard } from "@/components/stats/stats-dashboard";
import { Skeleton } from "@/components/glass/primitives";
import { getStatsDashboard } from "@/lib/queries/stats";
import { getCurrentUser } from "@/lib/supabase/auth";

export default function StatsPage() {
  return (
    <AppShell>
      <Suspense fallback={<StatsLoading />}>
        <StatsContent />
      </Suspense>
    </AppShell>
  );
}

async function StatsContent() {
  await connection();
  const current = await getCurrentUser();
  if (!current) redirect("/login?next=/stats");

  const dashboard = await getStatsDashboard(
    current.user.id,
    current.profile?.daily_goal_words ?? 1000,
  );

  return <StatsDashboard {...dashboard} />;
}

function StatsLoading() {
  return (
    <main
      className="mx-auto max-w-6xl space-y-4 px-4 py-10"
      aria-label="Loading reading stats"
    >
      <Skeleton className="h-4 w-44" />
      <Skeleton className="h-12 w-64" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-48" />
        <Skeleton className="h-48" />
      </div>
      <Skeleton className="h-64" />
    </main>
  );
}
