import { NextResponse } from "next/server";
import { z } from "zod";
import {
  ARCHIVE_SYSTEM_PROMPT,
  buildArchiveUserMessage,
  filterArchivePassagesToBoundary,
} from "@/lib/ai/archive";
import { getAnthropicClient } from "@/lib/ai/anthropic";
import { aiConfig } from "@/lib/ai/config";
import { chunkText, htmlToText } from "@/lib/ai/chunk";
import { embedTexts } from "@/lib/ai/embed";
import { logAiUsage, assertQuota, AiQuotaExceededError } from "@/lib/ai/usage";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { canReadMature } from "@/lib/queries/stories";

const requestSchema = z.object({
  storyId: z.string().uuid(),
  question: z.string().trim().min(2).max(500),
});

export async function POST(request: Request) {
  if (!aiConfig.enabled) {
    return NextResponse.json({ error: "The Archive is unavailable right now." }, { status: 503 });
  }
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Send a valid Archive question." }, { status: 400 });
  }
  const parsed = requestSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "Add a question of 2 to 500 characters." }, { status: 400 });
  }

  const userClient = await createClient();
  const { data: { user }, error: authError } = await userClient.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Sign in to ask the Archive." }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: story, error: storyError } = await admin
    .from("stories")
    .select("id,author_id,title,is_published,is_hidden,maturity")
    .eq("id", parsed.data.storyId)
    .maybeSingle();
  if (storyError) {
    return NextResponse.json({ error: "This story could not be checked." }, { status: 500 });
  }
  if (!story) return NextResponse.json({ error: "This story is unavailable." }, { status: 404 });

  const isAuthor = story.author_id === user.id;
  if ((!story.is_published || story.is_hidden) && !isAuthor) {
    return NextResponse.json({ error: "This story is unavailable." }, { status: 404 });
  }
  const { data: profile, error: profileError } = await userClient
    .from("profiles")
    .select("show_mature,birthdate")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) {
    return NextResponse.json({ error: "Your reading settings could not be checked." }, { status: 500 });
  }
  if (story.maturity === "mature" && !canReadMature(profile)) {
    return NextResponse.json({ error: "Confirm your age and mature-content setting to use the Archive." }, { status: 403 });
  }

  try {
    await assertQuota(user.id, "ask");
  } catch (error) {
    if (error instanceof AiQuotaExceededError) {
      return NextResponse.json({ error: error.message }, { status: 429 });
    }
    console.error("Archive quota check failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "The Archive could not check today's usage limit." }, { status: 500 });
  }

  let chapters: {
    id: string;
    number: number;
    status: string;
    content_html?: string;
  }[] = [];
  let furthestRead = 0;
  if (isAuthor) {
    const { data, error } = await admin
      .from("chapters")
      .select("id,number,status,content_html")
      .eq("story_id", story.id)
      .order("number", { ascending: true })
      .limit(500);
    if (error) {
      return NextResponse.json({ error: "The story's chapters could not be loaded." }, { status: 500 });
    }
    chapters = data ?? [];
    furthestRead = chapters.at(-1)?.number ?? 0;
  } else {
    const { data: progress, error: progressError } = await userClient
      .from("reading_progress")
      .select("furthest_chapter_number")
      .eq("story_id", story.id)
      .eq("user_id", user.id)
      .maybeSingle();
    if (progressError) {
      return NextResponse.json({ error: "Your reading progress could not be checked." }, { status: 500 });
    }
    furthestRead = progress?.furthest_chapter_number ?? 0;
    const { data, error } = await admin
      .from("chapters")
      .select("id,number,status")
      .eq("story_id", story.id)
      .eq("status", "published")
      .lte("number", furthestRead)
      .order("number", { ascending: true })
      .limit(500);
    if (error) {
      return NextResponse.json({ error: "Readable chapters could not be loaded." }, { status: 500 });
    }
    chapters = data ?? [];
  }

  const chapterIds = chapters.map(({ id }) => id);
  const { data: summaryRows, error: summariesError } = chapterIds.length
    ? await admin
      .from("chapter_summaries")
      .select("chapter_id,summary")
      .eq("story_id", story.id)
      .in("chapter_id", chapterIds)
    : { data: [], error: null };
  if (summariesError) {
    return NextResponse.json({ error: "Story summaries could not be loaded." }, { status: 500 });
  }
  const chapterNumberById = new Map(chapters.map(({ id, number }) => [id, number]));
  const summaries = (summaryRows ?? [])
    .flatMap((row) => {
      const chapterNumber = chapterNumberById.get(row.chapter_id);
      return chapterNumber === undefined ? [] : [{ chapterNumber, summary: row.summary }];
    })
    .sort((a, b) => a.chapterNumber - b.chapterNumber)
    .slice(-30);

  let passages: { chapterNumber: number; content: string }[] = [];
  if (furthestRead > 0) {
    try {
      const [embedding] = await embedTexts([parsed.data.question]);
      if (!embedding) throw new Error("The question embedding was empty.");
      const { data, error } = await admin.rpc("match_story_chunks", {
        p_story: story.id,
        p_embedding: `[${embedding.join(",")}]`,
        p_max_chapter: furthestRead,
        p_k: 6,
      });
      if (error) throw new Error("Relevant story passages could not be loaded.");
      const rows: unknown[] = Array.isArray(data) ? data : [];
      const retrieved = rows.flatMap((row) => {
        if (!row || typeof row !== "object") return [];
        const chapterNumber = "chapter_number" in row ? row.chapter_number : null;
        const content = "content" in row ? row.content : null;
        return typeof chapterNumber === "number" && typeof content === "string"
          ? [{ chapterNumber, content }]
          : [];
      });
      passages = filterArchivePassagesToBoundary(retrieved, furthestRead);
    } catch (error) {
      console.error("Archive retrieval failed:", error instanceof Error ? error.message : "unknown error");
      return NextResponse.json({ error: "The Archive could not search the available chapters." }, { status: 503 });
    }
  }

  if (isAuthor) {
    let remainingWords = 1800;
    const authorChapters = chapters
      .filter((chapter) => !story.is_published || story.is_hidden || chapter.status !== "published")
      .reverse();
    for (const chapter of authorChapters) {
      if (!remainingWords || typeof chapter.content_html !== "string") continue;
      const content = htmlToText(chapter.content_html);
      const selected = chunkText(content, { maxWords: Math.min(350, remainingWords), overlapWords: 0 })[0];
      if (!selected) continue;
      const wordCount = selected.split(/\s+/).length;
      passages.push({ chapterNumber: chapter.number, content: selected });
      remainingWords -= wordCount;
    }
  }

  let stream;
  try {
    const client = getAnthropicClient();
    stream = client.messages.stream({
      model: aiConfig.writerModel,
      max_tokens: 500,
      system: ARCHIVE_SYSTEM_PROMPT,
      messages: [{
        role: "user",
        content: buildArchiveUserMessage(parsed.data.question, passages, summaries),
      }],
    }, { signal: request.signal });
  } catch (error) {
    console.error("Archive response could not be started:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "The Archive could not start a response." }, { status: 503 });
  }

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        const finalMessage = await stream.finalMessage();
        await logAiUsage({
          userId: user.id,
          feature: "ask",
          model: aiConfig.writerModel,
          inputTokens: finalMessage.usage.input_tokens,
          outputTokens: finalMessage.usage.output_tokens,
        });
        controller.close();
      } catch (error) {
        if (!request.signal.aborted) {
          console.error("Archive stream failed:", error instanceof Error ? error.message : "unknown error");
          controller.error(new Error("The Archive response was interrupted."));
        } else {
          controller.close();
        }
      }
    },
  });

  return new Response(body, {
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "text/plain; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
