"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Flame } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function StreakChip() {
  const [state, setState] = useState<
    { authenticated: false } | { authenticated: true; streak: number | null } | null
  >(null);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    void (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        if (active) setState({ authenticated: false });
        return;
      }

      const { data, error } = await supabase.rpc("my_stats");
      const stats =
        data && typeof data === "object"
          ? (data as Record<string, unknown>)
          : {};
      const streak = Number(stats.streak);
      if (active) {
        setState({
          authenticated: true,
          streak: error || !Number.isFinite(streak) ? null : streak,
        });
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  if (!state || !state.authenticated) {
    return (
      <Link
        href={state ? "/login" : "/stats"}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--glass-border)] bg-white/5 px-3 text-xs text-[var(--text-soft)] transition-shadow hover:shadow-[0_0_16px_rgba(140,90,255,.25)]"
      >
        <Flame size={15} aria-hidden="true" />
        <span>{state ? "Begin a streak" : "Reading stats"}</span>
      </Link>
    );
  }

  const count = state.streak;

  return (
    <Link
      href="/stats"
      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--glass-border)] bg-white/5 px-3 text-xs text-[var(--text-soft)] transition-shadow hover:shadow-[0_0_16px_rgba(140,90,255,.25)]"
      aria-label={
        count === null
          ? "Open your reading stats"
          : `Night streak: ${count} ${count === 1 ? "night" : "nights"}. Open stats.`
      }
    >
      <Flame size={15} aria-hidden="true" />
      <span>{count === null ? "Reading stats" : `Night streak · ${count}`}</span>
    </Link>
  );
}
