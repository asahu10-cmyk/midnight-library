"use client";

import type { ReactNode } from "react";
import { useActionState } from "react";

type ActionResult = { error?: string; success?: string };
type Action = (formData: FormData) => Promise<ActionResult>;

export function AdminActionForm({
  action,
  buttonLabel,
  children,
  className = "grid gap-3",
}: {
  action: Action;
  buttonLabel: string;
  children: ReactNode;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(
    async (_previous: ActionResult, formData: FormData) => action(formData),
    {},
  );
  return (
    <form action={formAction} className={className}>
      {children}
      <button disabled={pending} className="min-h-11 w-fit rounded-full bg-white/10 px-4 text-sm font-medium hover:bg-white/15 disabled:opacity-50">
        {pending ? "Saving…" : buttonLabel}
      </button>
      {(state.error || state.success) && (
        <p role="status" className={`text-sm ${state.error ? "text-rose-200" : "text-[var(--text-muted)]"}`}>
          {state.error ?? state.success}
        </p>
      )}
    </form>
  );
}
