"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard, GlassInput, GlowButton } from "@/components/glass/primitives";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) setError("Your password could not be updated.");
    else router.push("/login");
  }

  return (
    <AppShell>
      <main className="page-enter mx-auto flex min-h-[calc(100vh-160px)] max-w-md items-center px-4 py-10">
        <GlassCard className="w-full p-6 sm:p-8">
          <h1 className="font-[family-name:var(--font-playfair)] text-4xl font-semibold">Reset password</h1>
          <form onSubmit={submit} className="mt-6 grid gap-3">
            <GlassInput type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required placeholder="New password" />
            {error && <p role="alert" className="text-sm text-[var(--gold)]">{error}</p>}
            <GlowButton type="submit">Save password</GlowButton>
          </form>
        </GlassCard>
      </main>
    </AppShell>
  );
}
