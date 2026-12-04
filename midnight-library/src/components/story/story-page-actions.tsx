"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import {
  addToLibraryAction,
  deleteReviewAction,
  reportStoryAction,
  saveReviewAction,
  toggleStoryFollowAction,
  type StoryActionState,
} from "@/lib/actions/story";

const initialState: StoryActionState = {};

export function StoryActions({
  storyId,
  signedIn,
  isAuthor,
  initialFollowing,
  initialShelf,
}: {
  storyId: string;
  signedIn: boolean;
  isAuthor: boolean;
  initialFollowing: boolean;
  initialShelf: "reading" | "want_to_read" | "finished" | null;
}) {
  const [followState, followAction, followPending] = useActionState(
    toggleStoryFollowAction,
    initialState,
  );
  const [shelfState, shelfAction, shelfPending] = useActionState(
    addToLibraryAction,
    initialState,
  );
  const [reportState, reportAction, reportPending] = useActionState(
    reportStoryAction,
    initialState,
  );
  const [shareMessage, setShareMessage] = useState("");

  useEffect(() => {
    if (reportState.success) toast.success(reportState.success);
    if (reportState.error) toast.error(reportState.error);
  }, [reportState.error, reportState.success]);

  const following = followState.following ?? initialFollowing;

  async function shareStory() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: document.title, url });
        setShareMessage("Story shared.");
        return;
      }
      await navigator.clipboard.writeText(url);
      setShareMessage("Story link copied.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setShareMessage("The link could not be copied. Copy it from your address bar.");
    }
  }

  if (!signedIn || isAuthor) {
    return (
      <div className="flex flex-wrap gap-3">
        {!signedIn && (
          <Link className="glass inline-flex min-h-11 items-center rounded-full px-5 text-sm" href="/login">
            Sign in to add or follow
          </Link>
        )}
        {isAuthor && (
          <Link className="glass inline-flex min-h-11 items-center rounded-full px-5 text-sm" href="/studio">
            Manage your story
          </Link>
        )}
        <button type="button" onClick={shareStory} className="glass min-h-11 rounded-full px-5 text-sm">
          Share
        </button>
        {shareMessage && <span role="status" className="self-center text-sm text-[var(--text-muted)]">{shareMessage}</span>}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-start gap-3">
      <form action={shelfAction} className="flex min-h-11 items-center gap-2 rounded-full border border-[var(--glass-border)] bg-white/5 p-1 pl-4">
        <input type="hidden" name="storyId" value={storyId} />
        <label htmlFor="story-shelf" className="sr-only">Add story to shelf</label>
        <select
          id="story-shelf"
          name="shelf"
          defaultValue={initialShelf ?? "want_to_read"}
          className="max-w-40 bg-transparent text-sm text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--gold)]"
        >
          <option value="reading">Reading</option>
          <option value="want_to_read">Want to read</option>
          <option value="finished">Finished</option>
        </select>
        <button disabled={shelfPending} className="min-h-9 rounded-full bg-white/10 px-4 text-sm font-medium hover:bg-white/15 disabled:opacity-50">
          {shelfPending ? "Saving…" : "Save shelf"}
        </button>
        {(shelfState.error || shelfState.success) && (
          <span role="status" className="sr-only">{shelfState.error ?? shelfState.success}</span>
        )}
      </form>

      <form action={followAction}>
        <input type="hidden" name="storyId" value={storyId} />
        <button
          disabled={followPending}
          className="glass min-h-11 rounded-full px-5 text-sm font-medium hover:border-white/40 disabled:opacity-50"
        >
          {followPending ? "Saving…" : following ? "Following" : "Follow story"}
        </button>
      </form>
      <button type="button" onClick={shareStory} className="glass min-h-11 rounded-full px-5 text-sm">
        Share
      </button>

      <div className="basis-full text-sm text-[var(--text-muted)]" aria-live="polite">
        {followState.error || followState.success || shelfState.error || shelfState.success || shareMessage}
      </div>

      <details className="basis-full">
        <summary className="min-h-11 w-fit cursor-pointer rounded-full px-4 py-3 text-sm text-[var(--text-muted)] underline-offset-4 hover:underline">
          Report this story
        </summary>
        <form action={reportAction} className="glass-solid mt-2 grid max-w-xl gap-3 p-4">
          <input type="hidden" name="storyId" value={storyId} />
          <label className="grid gap-2 text-sm">
            Reason
            <select name="reason" required defaultValue="other" className="glass-input">
              <option value="copyright">Copyright concern</option>
              <option value="sexual_minors">Sexual content involving minors</option>
              <option value="sexual_content">Sexual content</option>
              <option value="hate">Hate speech</option>
              <option value="harassment">Harassment</option>
              <option value="spam">Spam</option>
              <option value="violence">Violence</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label className="grid gap-2 text-sm">
            Note (optional)
            <textarea name="note" maxLength={1000} rows={3} className="glass-input rounded-2xl py-3" />
          </label>
          <button disabled={reportPending} className="min-h-11 w-fit rounded-full bg-white/10 px-5 text-sm hover:bg-white/15 disabled:opacity-50">
            {reportPending ? "Sending…" : "Send report"}
          </button>
          {(reportState.error || reportState.success) && (
            <p role="status" className="text-sm text-[var(--text-muted)]">{reportState.error ?? reportState.success}</p>
          )}
        </form>
      </details>
    </div>
  );
}

export function ReviewForm({
  storyId,
  initialRating,
  initialBody,
  hasReview,
}: {
  storyId: string;
  initialRating: number;
  initialBody: string;
  hasReview: boolean;
}) {
  const router = useRouter();
  const [saveState, saveAction, savePending] = useActionState(
    async (state: StoryActionState, formData: FormData) => {
      const result = await saveReviewAction(state, formData);
      if (result.success) router.refresh();
      return result;
    },
    initialState,
  );
  const [deleteState, deleteAction, deletePending] = useActionState(
    async (state: StoryActionState, formData: FormData) => {
      const result = await deleteReviewAction(state, formData);
      if (result.success) router.refresh();
      return result;
    },
    initialState,
  );

  return (
    <div className="glass-solid mt-6 p-5">
      <h3 className="font-[family-name:var(--font-playfair)] text-xl font-semibold">
        {hasReview ? "Edit your review" : "Leave a review"}
      </h3>
      <form action={saveAction} className="mt-4 grid gap-4">
        <input type="hidden" name="storyId" value={storyId} />
        <fieldset className="grid gap-2 text-sm">
          <legend>Your rating</legend>
          <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
            {[1, 2, 3, 4, 5].map((rating) => (
              <label key={rating} className="grid size-11 cursor-pointer place-items-center rounded-full text-2xl text-[var(--text-muted)] transition-colors hover:text-[var(--gold)] has-[:checked]:text-[var(--gold)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--gold)]">
                <input
                  type="radio"
                  name="rating"
                  value={rating}
                  defaultChecked={initialRating ? initialRating === rating : rating === 5}
                  className="sr-only"
                  aria-label={`${rating} ${rating === 1 ? "star" : "stars"}`}
                />
                <span aria-hidden="true">★</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="grid gap-2 text-sm">
          Review (optional)
          <textarea
            name="body"
            defaultValue={initialBody}
            maxLength={3000}
            rows={4}
            className="glass-input rounded-2xl py-3"
            placeholder="What stayed with you?"
          />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button disabled={savePending} className="min-h-11 rounded-full bg-[linear-gradient(135deg,var(--primary-from),var(--primary-to))] px-5 text-sm font-semibold shadow-[var(--glow-primary)] disabled:opacity-50">
            {savePending ? "Saving…" : hasReview ? "Update review" : "Publish review"}
          </button>
        </div>
        {(saveState.error || saveState.success || deleteState.error || deleteState.success) && (
          <p role="status" className="text-sm text-[var(--text-muted)]">
            {saveState.error ?? saveState.success ?? deleteState.error ?? deleteState.success}
          </p>
        )}
      </form>
      {hasReview && (
        <form action={deleteAction} className="mt-2">
          <input type="hidden" name="storyId" value={storyId} />
          <button disabled={deletePending} className="min-h-11 rounded-full px-4 text-sm text-[var(--text-muted)] underline-offset-4 hover:underline disabled:opacity-50">
            {deletePending ? "Removing…" : "Delete review"}
          </button>
        </form>
      )}
    </div>
  );
}
