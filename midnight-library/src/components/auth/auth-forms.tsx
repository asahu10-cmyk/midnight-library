"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { GlassInput, GlowButton } from "@/components/glass/primitives";
import {
  loginAction,
  magicLinkAction,
  onboardingAction,
  signupAction,
  type AuthActionState,
} from "@/lib/actions/auth";
import { createClient } from "@/lib/supabase/client";

function PasswordInput({ name = "password", placeholder = "Password" }: { name?: string; placeholder?: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <GlassInput name={name} type={visible ? "text" : "password"} placeholder={placeholder} minLength={8} required />
      <button type="button" onClick={() => setVisible((value) => !value)} className="absolute right-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full" aria-label={visible ? "Hide password" : "Show password"}>
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

export function LoginForm() {
  const [state, action] = useActionState<AuthActionState, FormData>(loginAction, {});
  const [magicState, magicAction] = useActionState<AuthActionState, FormData>(magicLinkAction, {});
  async function googleLogin() {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? window.location.origin}/auth/callback` },
    });
  }
  return (
    <div className="grid gap-4">
      <form action={action} className="grid gap-3">
        <label><span className="sr-only">Email</span><GlassInput name="email" type="email" placeholder="Email address" required /></label>
        <label><span className="sr-only">Password</span><PasswordInput /></label>
        {state.error && <p role="alert" className="text-sm text-[var(--gold)]">{state.error}</p>}
        <GlowButton type="submit">Log in</GlowButton>
      </form>
      <form action={magicAction} className="grid gap-3">
        <label><span className="sr-only">Magic link email</span><GlassInput name="email" type="email" placeholder="Email for magic link" required /></label>
        {magicState.error && <p role="status" className="text-sm text-[var(--text-muted)]">{magicState.error}</p>}
        <GlowButton variant="glass" type="submit">Email me a magic link</GlowButton>
      </form>
      {process.env.NEXT_PUBLIC_GOOGLE_OAUTH_ENABLED === "true" && (
        <GlowButton variant="glass" type="button" onClick={googleLogin}>Continue with Google</GlowButton>
      )}
    </div>
  );
}

export function SignupForm() {
  const [state, action] = useActionState<AuthActionState, FormData>(signupAction, {});
  return (
    <form action={action} className="grid gap-3">
      <label><span className="sr-only">Username</span><GlassInput name="username" placeholder="Username" pattern="[a-zA-Z0-9_]{3,24}" required /></label>
      <label><span className="sr-only">Email</span><GlassInput name="email" type="email" placeholder="Email address" required /></label>
      <label><span className="sr-only">Password</span><PasswordInput /></label>
      {state.error && <p role="alert" className="text-sm text-[var(--gold)]">{state.error}</p>}
      <GlowButton type="submit">Create account</GlowButton>
    </form>
  );
}

const genres = [
  [1, "Fantasy"], [2, "Romance"], [3, "Science Fiction"], [4, "Mystery"], [5, "Horror"],
  [6, "LitRPG"], [7, "Action"], [8, "Drama"], [9, "Comedy"], [10, "Historical"],
  [11, "Young Adult"], [12, "Fanfiction"], [13, "Slice of Life"], [14, "Poetry"], [15, "Non-fiction"],
] as const;

export function OnboardingForm() {
  const [state, action] = useActionState<AuthActionState, FormData>(onboardingAction, {});
  return (
    <form action={action} className="grid gap-5">
      <label className="grid gap-2 text-sm">
        Display name
        <GlassInput name="displayName" minLength={2} maxLength={60} required />
      </label>
      <label className="grid gap-2 text-sm">
        Birthdate
        <GlassInput name="birthdate" type="date" required />
      </label>
      <fieldset>
        <legend className="mb-3 text-sm">Choose at least three genres</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {genres.map(([id, name]) => (
            <label key={id} className="flex min-h-11 items-center gap-2 rounded-full border border-[var(--glass-border)] px-3 text-sm">
              <input name="genres" type="checkbox" value={id} className="accent-[var(--violet)]" />
              {name}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input name="mature" type="checkbox" className="size-5 accent-[var(--violet)]" />
        Show mature stories (18+)
      </label>
      {state.error && <p role="alert" className="text-sm text-[var(--gold)]">{state.error}</p>}
      <GlowButton type="submit">Enter the library</GlowButton>
    </form>
  );
}
