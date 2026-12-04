import type { ReactNode } from "react";
import { forbidden } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { getModeratorContext } from "@/lib/supabase/moderation";

export const instant = false;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const current = await getModeratorContext();
  if (!current) forbidden();
  return <AppShell mobileNavMode="flow">{children}</AppShell>;
}
