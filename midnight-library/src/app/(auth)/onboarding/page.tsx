import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/glass/primitives";
import { OnboardingForm } from "@/components/auth/auth-forms";
import { getCurrentUser } from "@/lib/supabase/auth";

export const instant = false;

export default async function OnboardingPage() {
  const current = await getCurrentUser();
  if (!current) redirect("/login");
  return (
    <AppShell>
      <main className="page-enter mx-auto max-w-2xl px-4 py-10">
        <GlassCard className="p-6 sm:p-8">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">First chapter</p>
          <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold">Make this library yours</h1>
          <div className="mt-6"><OnboardingForm /></div>
        </GlassCard>
      </main>
    </AppShell>
  );
}
