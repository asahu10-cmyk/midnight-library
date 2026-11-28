"use client";

import { useActionState, useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Flag } from "lucide-react";
import { GlowButton } from "@/components/glass/primitives";
import { reportProfileAction, toggleFollowAction, type ProfileActionState } from "@/lib/actions/profile";

const initialReportState: ProfileActionState = {};

export function FollowButton({
  targetId,
  initialFollowing,
  followerCount,
  signedIn,
}: {
  targetId: string;
  initialFollowing: boolean;
  followerCount: number;
  signedIn: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [optimistic, setOptimistic] = useOptimistic(
    { following: initialFollowing, followerCount },
    (_current, next: { following: boolean; followerCount: number }) => next,
  );
  const count = new Intl.NumberFormat().format(optimistic.followerCount);

  if (!signedIn) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <GlowButton href="/login">Sign in to follow</GlowButton>
        <span className="text-sm text-[var(--text-muted)]">{count} followers</span>
      </div>
    );
  }

  function toggle() {
    const next = {
      following: !optimistic.following,
      followerCount: Math.max(0, optimistic.followerCount + (optimistic.following ? -1 : 1)),
    };
    startTransition(async () => {
      setError("");
      setOptimistic(next);
      const result = await toggleFollowAction(targetId);
      if (result.error) {
        setOptimistic(optimistic);
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <GlowButton type="button" variant={optimistic.following ? "glass" : "primary"} onClick={toggle} disabled={pending}>
        {pending ? "Saving…" : optimistic.following ? "Following" : "Follow"}
      </GlowButton>
      <span className="text-sm text-[var(--text-muted)]" aria-live="polite">{count} followers</span>
      {error && <span className="w-full text-sm text-rose-200" role="status">{error}</span>}
    </div>
  );
}

export function ReportProfile({ targetId, signedIn }: { targetId: string; signedIn: boolean }) {
  const [state, action, pending] = useActionState(reportProfileAction, initialReportState);
  if (!signedIn) return <Link className="text-sm text-[var(--text-muted)] underline underline-offset-4" href="/login">Sign in to report</Link>;

  return (
    <details className="mt-6 border-t border-white/10 pt-4">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm text-[var(--text-muted)] hover:text-[var(--text)]">
        <Flag size={16} aria-hidden="true" /> Report this profile
      </summary>
      <form action={action} className="mt-4 grid gap-4 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end">
        <input type="hidden" name="targetId" value={targetId} />
        <label className="block text-sm">
          Reason
          <select className="glass-select mt-2" name="reason" defaultValue="inappropriate" required>
            <option value="spam">Spam</option>
            <option value="harassment">Harassment</option>
            <option value="inappropriate">Inappropriate content</option>
            <option value="impersonation">Impersonation</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label className="block text-sm">
          Note (optional)
          <input className="glass-input mt-2" name="note" maxLength={500} />
        </label>
        <GlowButton type="submit" variant="glass" loading={pending}>Send report</GlowButton>
        {(state.error || state.success) && (
          <p className={`text-sm sm:col-span-3 ${state.error ? "text-rose-200" : "text-[var(--text-soft)]"}`} role="status" aria-live="polite">
            {state.error ?? state.success}
          </p>
        )}
      </form>
    </details>
  );
}
