"use client";

import { useActionState } from "react";
import {
  saveDailyGoalAction,
  type DailyGoalActionState,
} from "@/lib/actions/stats";
import { GlowButton, GlassInput } from "@/components/glass/primitives";

const initialState: DailyGoalActionState = {};

export function DailyGoalForm({ goal }: { goal: number }) {
  const [state, action, pending] = useActionState(
    saveDailyGoalAction,
    initialState,
  );

  return (
    <form action={action} className="mt-4 flex flex-wrap items-end gap-3">
      <label className="block min-w-0 flex-1 text-sm font-medium">
        Daily word goal
        <GlassInput
          className="mt-2"
          type="number"
          name="dailyGoalWords"
          min={100}
          max={20000}
          step={100}
          defaultValue={goal}
          required
        />
      </label>
      <GlowButton type="submit" loading={pending} className="shrink-0">
        Save goal
      </GlowButton>
      {(state.error || state.success) && (
        <p
          className={`w-full text-sm ${state.error ? "text-rose-200" : "text-[var(--text-soft)]"}`}
          role="status"
          aria-live="polite"
        >
          {state.error ?? state.success}
        </p>
      )}
      <p className="w-full text-xs leading-5 text-[var(--text-muted)]">
        Choose a steady pace between 100 and 20,000 words. Your goal can change
        whenever your reading rhythm does.
      </p>
    </form>
  );
}
