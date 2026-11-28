import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

if (process.env.NODE_ENV === "production") {
  throw new Error("Development seed data cannot be created in production.");
}
if (process.env.ALLOW_SEED !== "true") {
  throw new Error("Set ALLOW_SEED=true to run the development seed.");
}
if (process.env.SEED_ENV !== "development") {
  throw new Error("Set SEED_ENV=development to confirm this is a development Supabase project.");
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseUrl || !serviceRoleKey) {
  throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.");
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const authors = [
  { username: "marawren", name: "Mara Wren", email: "mara@seed.midnight-library.invalid" },
  { username: "orinvale", name: "Orin Vale", email: "orin@seed.midnight-library.invalid" },
  { username: "sableives", name: "Sable Ives", email: "sable@seed.midnight-library.invalid" },
];

const stories = [
  {
    title: "The Dragon Cartographer",
    slug: "the-dragon-cartographer",
    author: "marawren",
    blurb: "A young mapmaker charts the constellations hidden in the windows of a city, with a small dragon as an unlikely guide.",
    genres: ["fantasy", "slice-of-life"],
    tags: ["dragon", "found family", "slow magic"],
    status: "ongoing" as const,
    maturity: "everyone" as const,
    featured: true,
    chapters: [
      "On the night the northern lights appeared in the bakery window, Elian was measuring the space between two stars with a piece of thread. A little dragon watched from the chimney, guarding a map no one else could see.",
      "The old woman at the tram stop carried a brass compass that pointed toward whatever she had lost most recently. It turned once in Elian's palm and settled on the bakery, where the second star had gone out.",
      "At dawn, a paper constellation unfolded across the rooftops. Every window held one small light, and every neighbor came downstairs carrying a map of their own.",
    ],
  },
  {
    title: "A House at the Edge of Rain",
    slug: "a-house-at-the-edge-of-rain",
    author: "marawren",
    blurb: "A quiet boarding house accepts guests who arrive with storms in their pockets and leave with a little more room to breathe.",
    genres: ["fantasy", "drama"],
    tags: ["cozy fantasy", "healing", "found family"],
    status: "completed" as const,
    maturity: "everyone" as const,
    featured: false,
    chapters: [
      "The house only appeared when it rained. Its green door stood between a closed florist and a wall of ivy, and the brass bell sounded like a spoon against a teacup.",
      "Each guest left a jar on the kitchen shelf. In one, a summer storm rattled softly; in another, rain fell upward through a tiny blue sky.",
      "When the final jar was empty, the house did not disappear. It had learned the sound of people staying.",
    ],
  },
  {
    title: "The Last Lantern Keeper",
    slug: "the-last-lantern-keeper",
    author: "orinvale",
    blurb: "When the coastal beacons begin answering questions instead of ships, a reluctant keeper must decide which truths deserve a light.",
    genres: ["fantasy", "mystery"],
    tags: ["coastal", "mystery", "slow burn"],
    status: "ongoing" as const,
    maturity: "teen" as const,
    featured: true,
    chapters: [
      "The first answer arrived in a beam of green light: NOT YET. It crossed the water at midnight and landed on the keeper's kitchen wall, where no ship could see it.",
      "By morning, a stranger had left a salt-stiff letter beneath the lamp. The handwriting belonged to someone who had been missing for thirty years.",
      "The beacon turned toward the open sea without being lit. Far below, something answered with three slow flashes.",
    ],
  },
  {
    title: "Seven Minutes to Tomorrow",
    slug: "seven-minutes-to-tomorrow",
    author: "orinvale",
    blurb: "A night-shift astronomer discovers that the observatory clock runs seven minutes ahead for everyone except her.",
    genres: ["sci-fi", "mystery"],
    tags: ["time loop", "observatory", "friendship"],
    status: "hiatus" as const,
    maturity: "everyone" as const,
    featured: false,
    chapters: [
      "At 11:53, the clock chimed midnight. No one else looked up. Ren wrote the time in the logbook and underlined it twice.",
      "The telescope showed a familiar star field with one impossible addition: a second moon, small as a pinprick, reflected in the glass.",
      "The radio crackled with her own voice, older and tired: 'When the seven minutes are gone, remember the name of the station.'",
    ],
  },
  {
    title: "The Unfinished Letters",
    slug: "the-unfinished-letters",
    author: "sableives",
    blurb: "After inheriting a neighborhood stationery shop, June finds a drawer of letters that were written, saved, and never sent.",
    genres: ["romance", "drama"],
    tags: ["second chances", "letters", "small town"],
    status: "ongoing" as const,
    maturity: "mature" as const,
    featured: false,
    chapters: [
      "The letters were sorted by year, not by name. June found one addressed to herself, written in the careful hand of someone she had not spoken to since the winter her father died.",
      "She carried it to the river and opened it on the bench where the old stationery shop used to deliver parcels. The page held no apology, only a question she had been avoiding.",
      "At closing time, the bell over the door rang. A familiar coat hung in the doorway, damp from the evening rain, and a second letter waited in its pocket.",
    ],
  },
  {
    title: "A Small Atlas of Ordinary Magic",
    slug: "a-small-atlas-of-ordinary-magic",
    author: "sableives",
    blurb: "A city archivist catalogues the tiny, everyday enchantments that keep a winter neighborhood stitched together.",
    genres: ["slice-of-life", "comedy"],
    tags: ["gentle magic", "city life", "hopeful"],
    status: "completed" as const,
    maturity: "everyone" as const,
    featured: true,
    chapters: [
      "The laundromat dryer returned lost buttons with a note about where they had been. Most came back from coat pockets. One had travelled all the way from a wedding.",
      "At the corner grocer, oranges rolled toward people who needed a reason to stop and talk. Mrs. Cho called it produce with a civic conscience.",
      "By spring, the atlas had no blank pages left. The city began writing in the margins.",
    ],
  },
];

async function findOrCreateAuthor(author: (typeof authors)[number]) {
  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", author.username)
    .maybeSingle();
  if (profile) return profile.id;

  const { data, error } = await supabase.auth.admin.createUser({
    email: author.email,
    password: randomBytes(32).toString("base64url"),
    email_confirm: true,
    user_metadata: { full_name: author.name },
  });
  if (error || !data.user) throw error ?? new Error(`Could not create ${author.username}.`);
  const { error: profileError } = await supabase
    .from("profiles")
    .update({ username: author.username, display_name: author.name, role: "writer" })
    .eq("id", data.user.id);
  if (profileError) throw profileError;
  return data.user.id;
}

async function main() {
  const authorIds = new Map<string, string>();
  for (const author of authors) authorIds.set(author.username, await findOrCreateAuthor(author));

  const { data: genres, error: genreError } = await supabase
    .from("genres")
    .select("id,slug");
  if (genreError) throw genreError;
  const genreIds = new Map((genres ?? []).map((genre) => [genre.slug, genre.id]));

  for (const [index, story] of stories.entries()) {
    const authorId = authorIds.get(story.author);
    if (!authorId) throw new Error(`Missing seeded author ${story.author}.`);
    const date = new Date(Date.now() - index * 36 * 60 * 60 * 1000).toISOString();
    const { data: savedStory, error: storyError } = await supabase
      .from("stories")
      .upsert(
        {
          author_id: authorId,
          title: story.title,
          slug: story.slug,
          blurb: story.blurb,
          language: "en",
          status: story.status,
          maturity: story.maturity,
          tags: story.tags,
          rights_confirmed: true,
          is_published: true,
          is_featured: story.featured,
          published_at: date,
        },
        { onConflict: "slug" },
      )
      .select("id")
      .single();
    if (storyError || !savedStory) throw storyError ?? new Error(`Could not seed ${story.slug}.`);

    const genreRows = story.genres.flatMap((slug) => {
      const genreId = genreIds.get(slug);
      return genreId ? [{ story_id: savedStory.id, genre_id: genreId }] : [];
    });
    const { error: relationError } = await supabase
      .from("story_genres")
      .upsert(genreRows, { onConflict: "story_id,genre_id" });
    if (relationError) throw relationError;

    const chapterRows = story.chapters.map((text, chapterIndex) => {
      const number = chapterIndex + 1;
      const title = [
        "A map of the dark",
        "The distance between lights",
        "Where morning begins",
      ][chapterIndex];
      const words = text.split(/\s+/).length;
      const escaped = text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
      const publishedAt = new Date(Date.parse(date) + chapterIndex * 60 * 60 * 1000).toISOString();
      return {
        story_id: savedStory.id,
        number,
        title,
        content: {
          type: "doc",
          content: [{ type: "paragraph", content: [{ type: "text", text }] }],
        },
        content_html: `<p>${escaped}</p>`,
        word_count: words,
        status: "published" as const,
        published_at: publishedAt,
      };
    });
    const { error: chapterError } = await supabase
      .from("chapters")
      .upsert(chapterRows, { onConflict: "story_id,number" });
    if (chapterError) throw chapterError;
    console.log(`Seeded ${story.title}`);
  }

  const { error: rankingError } = await supabase.rpc("refresh_rankings");
  if (rankingError) throw rankingError;
  console.log("Development library seed complete.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Seed failed.");
  process.exitCode = 1;
});
