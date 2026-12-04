"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function NotificationBell() {
  const [userId, setUserId] = useState<string | null>(null);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | undefined;
    let disposed = false;
    void (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || disposed) return;
      const activeUserId = user.id;
      setUserId(activeUserId);
      const { count } = await supabase.from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", activeUserId)
        .is("read_at", null);
      if (!disposed) setUnread(count ?? 0);
      channel = supabase
        .channel(`notifications-${activeUserId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "notifications",
            filter: `user_id=eq.${activeUserId}`,
          },
          async () => {
            const { count } = await supabase.from("notifications")
              .select("id", { count: "exact", head: true })
              .eq("user_id", activeUserId)
              .is("read_at", null);
            setUnread(count ?? 0);
          },
        )
        .subscribe();
    })();
    return () => {
      disposed = true;
      if (channel) void supabase.removeChannel(channel);
    };
  }, []);

  if (!userId) return null;
  return (
    <Link
      href="/notifications"
      aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
      className="relative flex min-h-11 min-w-11 items-center justify-center rounded-full border border-[var(--glass-border)] bg-white/5 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]"
    >
      <Bell size={18} aria-hidden="true" />
      {unread > 0 && (
        <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-[var(--violet)] px-1 text-[10px] font-semibold text-white" aria-hidden="true">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
  );
}
