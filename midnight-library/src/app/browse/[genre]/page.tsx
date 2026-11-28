import { Suspense } from "react";
import { notFound } from "next/navigation";
import { BrowsePageView } from "@/components/discovery/browse-page";
import { GlassCard } from "@/components/glass/primitives";
import { getGenres } from "@/lib/queries/stories";

type Props = {
  params: Promise<{ genre: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function BrowseGenrePage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<BrowseGenreSkeleton />}>
      <BrowseGenreContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function BrowseGenreContent({ params, searchParams }: Props) {
  const [{ genre }, filters, genres] = await Promise.all([
    params,
    searchParams,
    getGenres(),
  ]);
  if (!genres.some((item) => item.slug === genre)) notFound();
  return <BrowsePageView searchParams={filters} genreSlug={genre} />;
}

function BrowseGenreSkeleton() {
  return (
    <main className="mx-auto max-w-6xl space-y-5 px-4 py-10" aria-label="Loading genre">
      <GlassCard className="h-52" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[0, 1, 2, 3].map((item) => <GlassCard key={item} className="h-72" />)}
      </div>
    </main>
  );
}
