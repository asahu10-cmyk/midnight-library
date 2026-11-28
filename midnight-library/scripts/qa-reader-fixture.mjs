import { createServer } from "node:http";

const storyId = "11111111-1111-4111-8111-111111111111";
const authorId = "22222222-2222-4222-8222-222222222222";
const readerId = "33333333-3333-4333-8333-333333333333";
const story = {
  id: storyId,
  title: "A Lantern Beneath the Tide",
  slug: "qa-reader-story",
  author_id: authorId,
  status: "ongoing",
  maturity: "everyone",
  is_published: true,
  is_hidden: false,
  chapter_count: 3,
};
const prose = "The old library breathed with the tide, and every lantern kept a small blue flame. Mara followed the quiet light between the shelves, listening for the sea beyond the stone. Each page carried a name she almost remembered, and each name drew her farther into the night.";
const chapters = Array.from({ length: 3 }, (_, index) => {
  const number = index + 1;
  return {
    id: `44444444-4444-4444-8444-${String(number).padStart(12, "0")}`,
    story_id: storyId,
    number,
    title: ["The Drowned Index", "A Map of Salt", "The Lantern Keeper"][index],
    content_html: Array.from({ length: 26 }, (_, paragraph) =>
      `<p>${prose}${paragraph % 4 === 3 ? ` <em>Chapter ${number} — passage ${paragraph + 1}.</em>` : ""}</p>`,
    ).join(""),
    word_count: 1200,
    status: "published",
    author_note: number === 1 ? "Thank you for reading. Keep a little light for the road home." : null,
    view_count: 32,
    vote_count: 5,
    comment_count: 4,
    published_at: "2026-10-12T12:00:00.000Z",
  };
});
const comments = chapters.flatMap((chapter) =>
  Array.from({ length: 4 }, (_, index) => ({
    id: `55555555-5555-4555-8555-${String(chapter.number * 10 + index + 1).padStart(12, "0")}`,
    chapter_id: chapter.id,
    user_id: readerId,
    body: `A thoughtful reader note ${index + 1}: the lantern imagery makes this passage glow.`,
    is_hidden: false,
    created_at: `2026-10-${String(12 + index).padStart(2, "0")}T12:00:00.000Z`,
  })),
);
const profiles = [
  { id: authorId, username: "lanternkeeper", display_name: "Mara Vale", avatar_url: null, bio: null },
  { id: readerId, username: "nightreader", display_name: "Night Reader", avatar_url: null, bio: null },
];

function matches(row, params) {
  for (const [key, condition] of params) {
    if (key === "select" || key === "order" || key === "limit" || key === "offset") continue;
    if (condition.startsWith("eq.") && String(row[key]) !== condition.slice(3)) return false;
    if (condition.startsWith("gt.") && !(Number(row[key]) > Number(condition.slice(3)))) return false;
  }
  return true;
}

function respond(response, status, data, headers = {}) {
  response.writeHead(status, { "content-type": "application/json", ...headers });
  response.end(data === null ? "" : JSON.stringify(data));
}

const server = createServer((request, response) => {
  const url = new URL(request.url ?? "/", "http://127.0.0.1:54321");
  if (request.method === "OPTIONS") {
    response.writeHead(204, { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" });
    response.end();
    return;
  }
  if (url.pathname === "/auth/v1/user") {
    respond(response, 401, { code: "invalid_token", msg: "No QA session." });
    return;
  }
  if (url.pathname.startsWith("/rest/v1/rpc/")) {
    respond(response, 204, null);
    return;
  }
  const table = url.pathname.replace("/rest/v1/", "");
  const rows = table === "stories"
    ? [story]
    : table === "chapters"
      ? chapters
      : table === "profiles"
        ? profiles
        : table === "comments"
          ? comments
          : [];
  let result = rows.filter((row) => matches(row, url.searchParams));
  const order = url.searchParams.get("order");
  if (order) {
    const column = order.split(".")[0];
    result = [...result].sort((a, b) => String(a[column]).localeCompare(String(b[column])));
  }
  const limit = Number(url.searchParams.get("limit"));
  if (limit > 0) result = result.slice(0, limit);
  respond(response, 200, result, { "content-range": `0-${Math.max(result.length - 1, 0)}/${result.length}` });
});

server.listen(54321, "127.0.0.1", () => console.log("QA Supabase fixture listening on 127.0.0.1:54321"));
