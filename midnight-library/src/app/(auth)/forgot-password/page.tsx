import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/glass/primitives";
import { LoginForm } from "@/components/auth/auth-forms";

export default function ForgotPasswordPage() {
  return (
    <AppShell>
      <main className="page-enter mx-auto flex min-h-[calc(100vh-160px)] max-w-md items-center px-4 py-10">
        <GlassCard className="w-full p-6 sm:p-8">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Account recovery</p>
          <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold">Return to the library</h1>
          <div className="mt-6"><LoginForm /></div>
        </GlassCard>
      </main>
    </AppShell>
  );
}
