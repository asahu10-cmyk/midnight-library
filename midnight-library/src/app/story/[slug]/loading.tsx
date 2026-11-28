import { AppShell } from "@/components/layout/app-shell";
import { Skeleton } from "@/components/glass/primitives";

export default function StoryLoading() {
  return (
    <AppShell>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="grid gap-6 lg:grid-cols-[330px_minmax(0,1fr)] lg:gap-10">
          <Skeleton className="mx-auto aspect-[2/3] w-full max-w-[330px] rounded-[var(--radius-cover)]" />
          <div className="space-y-5">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-14 w-4/5" />
            <Skeleton className="h-5 w-56" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-20" />)}
            </div>
            <Skeleton className="h-40" />
            <Skeleton className="h-12 w-48 rounded-full" />
          </div>
        </div>
        <div className="mt-10"><Skeleton className="h-12" /></div>
        <div className="mt-6 grid gap-3">{Array.from({ length: 3 }, (_, index) => <Skeleton key={index} className="h-20" />)}</div>
      </main>
    </AppShell>
  );
}
