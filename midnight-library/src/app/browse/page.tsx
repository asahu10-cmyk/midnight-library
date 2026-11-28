import { Suspense } from "react";
import { BrowsePageView } from "@/components/discovery/browse-page";
import { GlassCard } from "@/components/glass/primitives";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function BrowsePage({ searchParams }: Props) {
  return (
    <Suspense fallback={<BrowseSkeleton />}>
      <BrowseContent searchParams={searchParams} />
    </Suspense>
  );
}

async function BrowseContent({ searchParams }: Props) {
  return <BrowsePageView searchParams={await searchParams} />;
}

function BrowseSkeleton() {
  return (
    <main className="mx-auto max-w-6xl space-y-5 px-4 py-10" aria-label="Loading stories">
      <GlassCard className="h-52" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[0, 1, 2, 3].map((item) => <GlassCard key={item} className="h-72" />)}
      </div>
    </main>
  );
}
