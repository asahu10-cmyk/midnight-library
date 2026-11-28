import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/glass/primitives";
import { SignupForm } from "@/components/auth/auth-forms";

export default function SignupPage() {
  return (
    <AppShell>
      <main className="page-enter mx-auto flex min-h-[calc(100vh-160px)] max-w-md items-center px-4 py-10">
        <GlassCard className="w-full p-6 sm:p-8">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Begin your chronicle</p>
          <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold">Create account</h1>
          <div className="mt-6"><SignupForm /></div>
          <p className="mt-5 text-center text-sm text-[var(--text-muted)]">
            Already a reader? <Link className="text-[var(--text)] underline underline-offset-4" href="/login">Log in</Link>
          </p>
        </GlassCard>
      </main>
    </AppShell>
  );
}
