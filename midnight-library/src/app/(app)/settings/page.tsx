import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import { SectionLabel, Skeleton } from "@/components/glass/primitives";
import { signOutAction } from "@/lib/actions/auth";
import { AvatarUpload, DeleteAccountForm, EmailForm, EmailNotificationsForm, PasswordForm, ProfileSettingsForm, SettingsCard, UsernameForm } from "@/components/profile/settings-forms";
import { getCurrentUser } from "@/lib/supabase/auth";

export const instant = false;

export default function SettingsPage() {
  return (
    <AppShell mobileNavMode="flow">
      <Suspense fallback={<main className="mx-auto max-w-3xl px-4 py-10"><Skeleton className="h-96" /></main>}>
        <SettingsContent />
      </Suspense>
    </AppShell>
  );
}

async function SettingsContent() {
  await connection();
  const current = await getCurrentUser();
  if (!current?.profile) redirect("/login");
  const birthdate = current.profile.birthdate ? new Date(`${current.profile.birthdate}T00:00:00Z`) : null;
  const now = new Date();
  let age = birthdate ? now.getUTCFullYear() - birthdate.getUTCFullYear() : 0;
  if (birthdate && (
    now.getUTCMonth() < birthdate.getUTCMonth() ||
    (now.getUTCMonth() === birthdate.getUTCMonth() && now.getUTCDate() < birthdate.getUTCDate())
  )) age--;

  return (
      <main className="page-enter mx-auto max-w-3xl space-y-5 px-4 py-8 sm:py-12">
        <header className="mb-7">
          <SectionLabel>Your account</SectionLabel>
          <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold">Settings</h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">Shape your public profile and make the reading room yours.</p>
        </header>

        <SettingsCard title="Profile">
          <div className="mt-5">
            <AvatarUpload userId={current.user.id} avatarUrl={current.profile.avatar_url} />
          </div>
          <div className="mt-5 border-t border-white/10 pt-2">
            <ProfileSettingsForm profile={current.profile} isAdult={age >= 18} />
          </div>
          <div className="mt-6 border-t border-white/10 pt-2">
            <UsernameForm username={current.profile.username} />
          </div>
        </SettingsCard>

        <SettingsCard title="Sign-in details">
          <EmailForm email={current.user.email ?? ""} />
          <div className="mt-6 border-t border-white/10 pt-2">
            <PasswordForm />
          </div>
        </SettingsCard>

        <SettingsCard title="Email notifications">
          <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">Choose which story updates may reach your inbox. You can also unsubscribe from any email.</p>
          <div className="mt-4">
            <EmailNotificationsForm preferences={current.profile.email_prefs} />
          </div>
        </SettingsCard>

        <SettingsCard title="Account">
          <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">Deleting your account permanently removes your profile and associated personal data.</p>
          <div className="mt-4">
            <DeleteAccountForm />
          </div>
          <form action={signOutAction} className="mt-6 border-t border-white/10 pt-5">
            <button type="submit" className="min-h-11 rounded-full border border-[var(--glass-border)] px-5 text-sm font-semibold text-[var(--text-soft)] transition hover:bg-white/10">Sign out</button>
          </form>
        </SettingsCard>
      </main>
  );
}
