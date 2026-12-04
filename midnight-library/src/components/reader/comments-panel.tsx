"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

type Comment = {
  id: string;
  body: string;
  createdAt: string;
  updatedAt: string;
  userId: string;
  username: string;
  displayName: string | null;
  isAuthor: boolean;
  replies: Comment[];
};

type Thread = Omit<Comment, "replies"> & { replies: Comment[] };

type Props = {
  chapterId: string;
  chapterTitle: string;
  chapterNumber: number;
  storySlug: string;
  authorId: string;
  signedIn: boolean;
  userId: string | null;
  username: string | null;
  displayName: string | null;
  onCommentPosted?: (comment: Comment) => void;
  onCommentCountDelta?: (delta: number) => void;
};

async function postAction(action: string, input: unknown) {
  const response = await fetch("/api/read/actions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, input }),
  });
  if (!response.ok) return { error: "This action could not be completed." };
  return response.json();
}

function mapComment(row: Record<string, unknown>): Comment {
  return {
    id: String(row.id),
    body: String(row.body),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    userId: String(row.user_id),
    username: String(row.username ?? "reader"),
    displayName: typeof row.display_name === "string" ? row.display_name : null,
    isAuthor: Boolean(row.is_author),
    replies: Array.isArray(row.replies)
      ? row.replies.map((reply) => mapComment(reply as Record<string, unknown>))
      : [],
  };
}

export function CommentsPanel({
  chapterId,
  chapterTitle,
  chapterNumber,
  storySlug,
  authorId,
  signedIn,
  userId,
  username,
  displayName,
  onCommentPosted,
  onCommentCountDelta,
}: Props) {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [nextOffset, setNextOffset] = useState<number | null>(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [body, setBody] = useState("");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [editBody, setEditBody] = useState("");
  const [reporting, setReporting] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("other");
  const [reportNote, setReportNote] = useState("");
  const canComment = signedIn && userId !== authorId;

  const loadPage = useCallback(async (offset: number, append: boolean) => {
    setLoading(true);
    setError("");
    try {
      const url = `/api/read/${encodeURIComponent(storySlug)}/${chapterNumber}?comments=full&offset=${offset}`;
      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) throw new Error("Comments are unavailable right now.");
      const data = await response.json() as { comments?: Record<string, unknown>[]; nextOffset?: number | null };
      const loaded = (data.comments ?? []).map(mapComment);
      setThreads((current) => append ? [...current, ...loaded] : loaded);
      setNextOffset(data.nextOffset ?? null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Comments could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [chapterNumber, storySlug]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadPage(0, false);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadPage, chapterId]);

  async function submitComment(text: string, parentId?: string) {
    if (!signedIn || !userId) {
      setError("Sign in to join the conversation.");
      return;
    }
    const clean = text.trim();
    if (!clean || clean.length > 2000) return;
    setBusy(true);
    setError("");
    const optimisticId = `pending-${crypto.randomUUID()}`;
    const optimistic: Comment = {
      id: optimisticId,
      body: clean,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      userId,
      username: username ?? "reader",
      displayName,
      isAuthor: userId === authorId,
      replies: [],
    };
    if (parentId) {
      setThreads((current) => current.map((thread) => thread.id === parentId
        ? { ...thread, replies: [...thread.replies, optimistic] }
        : thread));
    } else {
      setThreads((current) => [optimistic, ...current]);
    }
    const result = await postAction("comment", { chapterId, body: clean, parentId });
    if (result.error || !result.comment) {
      setThreads((current) => parentId
        ? current.map((thread) => ({ ...thread, replies: thread.replies.filter((reply) => reply.id !== optimisticId) }))
        : current.filter((thread) => thread.id !== optimisticId));
      setError(result.error ?? "Your comment could not be posted.");
    } else {
      const saved = mapComment({ ...result.comment, is_author: userId === authorId, replies: [] });
      if (!parentId) onCommentPosted?.(saved);
      onCommentCountDelta?.(1);
      setThreads((current) => parentId
        ? current.map((thread) => thread.id === parentId
          ? { ...thread, replies: thread.replies.map((reply) => reply.id === optimisticId ? saved : reply) }
          : thread)
        : current.map((thread) => thread.id === optimisticId ? { ...saved, replies: [] } : thread));
      setBody("");
      setReplyingTo(null);
    }
    setBusy(false);
  }

  async function editComment(commentId: string) {
    const clean = editBody.trim();
    if (!clean || clean.length > 2000) return;
    setBusy(true);
    const result = await postAction("edit-comment", { commentId, body: clean });
    if (result.error || !result.comment) {
      setError(result.error ?? "Your comment could not be updated.");
    } else {
      const apply = (comment: Comment): Comment => comment.id === commentId
        ? { ...comment, body: result.comment.body, updatedAt: result.comment.updated_at }
        : { ...comment, replies: comment.replies.map(apply) };
      setThreads((current) => current.map(apply));
      setEditing(null);
      setEditBody("");
    }
    setBusy(false);
  }

  async function deleteComment(commentId: string) {
    if (!window.confirm("Delete this comment and its replies?")) return;
    setBusy(true);
    const result = await postAction("delete-comment", { commentId });
    if (result.error) {
      setError(result.error);
    } else {
      const deletedThread = threads.find((thread) => thread.id === commentId);
      onCommentCountDelta?.(-(deletedThread ? deletedThread.replies.length + 1 : 1));
      setThreads((current) => current
        .filter((thread) => thread.id !== commentId)
        .map((thread) => ({ ...thread, replies: thread.replies.filter((reply) => reply.id !== commentId) })));
    }
    setBusy(false);
  }

  async function reportComment(commentId: string) {
    const result = await postAction("report-comment", {
      commentId,
      reason: reportReason,
      note: reportNote,
    });
    setError(result.error ?? result.success ?? "");
    if (result.error) toast.error(result.error);
    else if (result.success) toast.success(result.success);
    setReporting(null);
    setReportNote("");
  }

  function renderComment(comment: Comment, isReply = false) {
    return (
      <article className={`reader-comment ${isReply ? "ml-3 border-l-2 border-violet-300/30 sm:ml-6" : ""}`} key={comment.id}>
        <div>
          <strong>{comment.displayName || comment.username}</strong>
          <span>@{comment.username}</span>
          {comment.isAuthor && <span className="rounded-full bg-[var(--violet)]/20 px-2 py-1 text-[10px] font-semibold text-[var(--text-soft)]">Author</span>}
          <time className="ml-auto" dateTime={comment.createdAt}>{new Date(comment.createdAt).toLocaleDateString()}</time>
        </div>
        {editing === comment.id ? (
          <form onSubmit={(event) => { event.preventDefault(); void editComment(comment.id); }}>
            <label htmlFor={`edit-${comment.id}`}>Edit your comment</label>
            <textarea id={`edit-${comment.id}`} maxLength={2000} value={editBody} onChange={(event) => setEditBody(event.target.value)} />
            <div className="flex flex-wrap gap-2">
              <button className="reader-primary-button" type="submit" disabled={busy || !editBody.trim()}>Save edit</button>
              <button className="min-h-11 rounded-full border border-white/15 px-4 text-sm" type="button" onClick={() => setEditing(null)}>Cancel</button>
            </div>
          </form>
        ) : (
          <p className="whitespace-pre-wrap break-words">{comment.body}</p>
        )}
        {comment.updatedAt !== comment.createdAt && <span className="mt-1 block text-[10px] text-[var(--text-muted)]">Edited</span>}
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {!isReply && canComment && <button className="min-h-11 text-xs text-[var(--text-muted)] hover:underline" type="button" onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}>Reply</button>}
          {userId === comment.userId && editing !== comment.id && (
            <>
              <button className="min-h-11 text-xs text-[var(--text-muted)] hover:underline" type="button" onClick={() => { setEditing(comment.id); setEditBody(comment.body); }}>Edit</button>
              <button className="min-h-11 text-xs text-[var(--text-muted)] hover:underline" type="button" onClick={() => void deleteComment(comment.id)}>Delete</button>
            </>
          )}
          {signedIn && userId !== comment.userId && (
            <button className="min-h-11 text-xs text-[var(--text-muted)] hover:underline" type="button" onClick={() => setReporting(reporting === comment.id ? null : comment.id)}>Report</button>
          )}
        </div>
        {reporting === comment.id && (
          <form onSubmit={(event) => { event.preventDefault(); void reportComment(comment.id); }}>
            <label htmlFor={`report-${comment.id}`}>Report reason</label>
            <select id={`report-${comment.id}`} className="glass-select" value={reportReason} onChange={(event) => setReportReason(event.target.value)}>
              <option value="other">Other</option><option value="spam">Spam</option><option value="harassment">Harassment</option><option value="hate">Hate speech</option><option value="sexual_content">Sexual content</option><option value="sexual_minors">Sexual content involving minors</option><option value="copyright">Copyright</option><option value="violence">Violence</option>
            </select>
            <label htmlFor={`report-note-${comment.id}`}>Additional details (optional)</label>
            <textarea id={`report-note-${comment.id}`} maxLength={1000} value={reportNote} onChange={(event) => setReportNote(event.target.value)} />
            <button type="submit" className="reader-primary-button">Send report</button>
          </form>
        )}
        {replyingTo === comment.id && (
          <form onSubmit={(event) => { event.preventDefault(); void submitComment((event.currentTarget.elements.namedItem("reply") as HTMLTextAreaElement).value, comment.id); }}>
            <label htmlFor={`reply-${comment.id}`}>Write a reply</label>
            <textarea id={`reply-${comment.id}`} name="reply" maxLength={2000} placeholder="Keep the conversation thoughtful." required />
            <button className="reader-primary-button" type="submit" disabled={busy}>Post reply</button>
          </form>
        )}
        {comment.replies.map((reply) => renderComment(reply, true))}
      </article>
    );
  }

  return (
    <div className="reader-comments">
      <p className="reader-sheet-context">Chapter {chapterNumber}: {chapterTitle}</p>
      {error && <p className="rounded-xl border border-rose-300/30 bg-rose-300/10 p-3 text-sm text-rose-100" role="status">{error}</p>}
      {loading && !threads.length && <p className="reader-empty-note" role="status">Opening the conversation…</p>}
      {!loading && !error && !threads.length && <p className="reader-empty-note">There are no whispers yet. Leave the first thoughtful note.</p>}
      {threads.map((thread) => renderComment(thread))}
      {nextOffset !== null && !loading && (
        <button type="button" className="min-h-11 rounded-full border border-white/15 px-4 text-sm hover:bg-white/10" onClick={() => void loadPage(nextOffset, true)}>Load older comments</button>
      )}
      {loading && threads.length > 0 && <p className="text-sm text-[var(--text-muted)]" role="status">Loading comments…</p>}
      {canComment ? (
        <form onSubmit={(event) => { event.preventDefault(); void submitComment(body); }}>
          <label htmlFor={`comment-${chapterId}`}>Add a whisper <span className="float-right text-xs text-[var(--text-muted)]">{body.length}/2000</span></label>
          <textarea id={`comment-${chapterId}`} maxLength={2000} value={body} onChange={(event) => setBody(event.target.value)} placeholder="Share a kind, thoughtful note." />
          <button className="reader-primary-button" type="submit" disabled={busy || loading || !body.trim()}>{busy ? "Posting…" : "Post whisper"}</button>
        </form>
      ) : (
        <p className="reader-empty-note">{userId === authorId ? "Writers cannot comment on their own chapter." : <><Link href="/login" className="underline">Sign in</Link> to join the conversation.</>}</p>
      )}
    </div>
  );
}
