import { NextResponse } from "next/server";
import {
  addReaderBookmarkAction,
  addReaderCommentAction,
  deleteReaderCommentAction,
  editReaderCommentAction,
  recordChapterViewAction,
  recordReadingAction,
  reportReaderCommentAction,
  reportReaderChapterAction,
  saveReaderProgressAction,
  saveReaderSettingsAction,
  toggleChapterVoteAction,
} from "@/lib/actions/reader";
import { toggleFollowAction } from "@/lib/actions/profile";

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { action, input } = payload as { action?: unknown; input?: unknown };
  if (typeof action !== "string") {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  let result: unknown;
  switch (action) {
    case "view":
      await recordChapterViewAction(
        (input as { chapterId?: string } | null)?.chapterId ?? "",
      );
      result = {};
      break;
    case "progress":
      result = await saveReaderProgressAction(input);
      break;
    case "reading":
      result = await recordReadingAction(input);
      break;
    case "vote":
      result = await toggleChapterVoteAction(
        (input as { chapterId?: string } | null)?.chapterId ?? "",
      );
      break;
    case "bookmark": {
      const bookmark = input as
        | { chapterId?: string; scrollPct?: number }
        | null;
      result = await addReaderBookmarkAction(
        bookmark?.chapterId ?? "",
        bookmark?.scrollPct ?? -1,
      );
      break;
    }
    case "comment":
      result = await addReaderCommentAction(input);
      break;
    case "edit-comment":
      result = await editReaderCommentAction(input);
      break;
    case "delete-comment":
      result = await deleteReaderCommentAction(
        (input as { commentId?: string } | null)?.commentId ?? "",
      );
      break;
    case "report-comment":
      result = await reportReaderCommentAction(input);
      break;
    case "report":
      result = await reportReaderChapterAction(input);
      break;
    case "settings":
      result = await saveReaderSettingsAction(input);
      break;
    case "follow":
      result = await toggleFollowAction(
        (input as { targetId?: string } | null)?.targetId ?? "",
      );
      break;
    default:
      return NextResponse.json(
        { error: "Unknown reader action." },
        { status: 400 },
      );
  }

  return NextResponse.json(result ?? {});
}
