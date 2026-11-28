import { NextResponse } from "next/server";
import {
  canReadMature,
  getBrowseStories,
  normalizeBrowseFilters,
} from "@/lib/queries/stories";
import { getCurrentUser } from "@/lib/supabase/auth";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const cursor = url.searchParams.get("cursor");
  if (cursor && cursor.length > 200) {
    return NextResponse.json({ error: "Invalid cursor" }, { status: 400 });
  }
  const current = await getCurrentUser();
  const stories = await getBrowseStories(
    normalizeBrowseFilters(url.searchParams),
    canReadMature(current?.profile),
    cursor,
  );
  return NextResponse.json(stories, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
