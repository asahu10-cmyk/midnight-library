import { AppShell } from "@/components/layout/app-shell";
import { Skeleton } from "@/components/glass/primitives";

export default function LibraryLoading() {
  return (
    <AppShell>
      <main
        className="mx-auto max-w-6xl px-4 py-8 sm:py-10"
        aria-label="Loading your library"
      >
        <Skeleton className="h-4 w-32" />
        <Skeleton className="mt-3 h-12 w-64" />
        <Skeleton className="mt-3 h-5 w-full max-w-xl" />
        <Skeleton className="mt-8 h-14 w-full max-w-2xl rounded-full" />
        <Skeleton className="mt-6 h-32" />
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="glass-solid p-3">
              <Skeleton className="aspect-[2/3] rounded-[var(--radius-cover)]" />
              <Skeleton className="mt-3 h-5 w-4/5" />
              <Skeleton className="mt-2 h-4 w-2/3" />
              <Skeleton className="mt-4 h-2 w-full" />
              <Skeleton className="mt-4 h-11 rounded-full" />
            </div>
          ))}
        </div>
      </main>
    </AppShell>
  );
}
