import { notFound } from "next/navigation";
import { ReaderExperience } from "@/components/reader/reader-experience";
import { aiConfig } from "@/lib/ai/config";

const storyId = "30000000-0000-4000-8000-000000000001";
const authorId = "30000000-0000-4000-8000-000000000002";
const chapterId = "30000000-0000-4000-8000-000000000003";

export default function ReaderDesignPreview() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="reader-page">
      <ReaderExperience
        story={{
          id: storyId,
          authorId,
          title: "The Lanterns Beneath the Tide",
          slug: "lanterns-beneath-the-tide",
          status: "ongoing",
          author: "M. Vale",
          chapterCount: 8,
        }}
        chapter={{
          id: chapterId,
          number: 3,
          title: "Where the water keeps its names",
          contentHtml: "<p>At dusk, Mara found a lantern glowing beneath the pier.</p><p>Its glass held a small, impossible tide. Every wave inside it carried a name she almost remembered.</p>",
          wordCount: 28,
          authorNote: null,
          viewCount: 128,
          voteCount: 12,
          commentCount: 3,
          aiAssisted: true,
        }}
        nextNumber={4}
        chapters={[
          { id: "30000000-0000-4000-8000-000000000004", number: 1, title: "The first tide" },
          { id: "30000000-0000-4000-8000-000000000005", number: 2, title: "Salt on the windows" },
          { id: chapterId, number: 3, title: "Where the water keeps its names" },
          { id: "30000000-0000-4000-8000-000000000006", number: 4, title: "A voice in the fog" },
        ]}
        previous={{ number: 2, title: "Salt on the windows" }}
        next={{ number: 4, title: "A voice in the fog" }}
        voted={false}
        authorFollowed={false}
        isSignedIn
        userId="30000000-0000-4000-8000-000000000007"
        username="midnightreader"
        displayName="Midnight Reader"
        initialProgress={0.42}
        initialComments={[]}
        bookmarks={[]}
        initialSettings={null}
        aiEnabled={aiConfig.enabled}
      />
    </main>
  );
}
