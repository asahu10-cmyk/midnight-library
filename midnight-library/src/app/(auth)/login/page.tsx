import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/glass/primitives";
import { LoginForm } from "@/components/auth/auth-forms";

export default function LoginPage() {
  return (
    <AppShell>
      <main className="page-enter mx-auto flex min-h-[calc(100vh-160px)] max-w-md items-center px-4 py-10">
        <GlassCard className="w-full p-6 sm:p-8">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Midnight Library</p>
          <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold">Welcome back</h1>
          <div className="mt-6"><LoginForm /></div>
          <p className="mt-5 text-center text-sm text-[var(--text-muted)]">
            New here? <Link className="text-[var(--text)] underline underline-offset-4" href="/signup">Create an account</Link>
          </p>
        </GlassCard>
      </main>
    </AppShell>
  );
}
