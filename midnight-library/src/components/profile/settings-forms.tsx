"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { GlassCard, GlassInput, GlassTextarea, GlowButton } from "@/components/glass/primitives";
import { createClient } from "@/lib/supabase/client";
import {
  changeEmailAction,
  changePasswordAction,
  changeUsernameAction,
  deleteAccountAction,
  saveAvatarAction,
  saveProfileAction,
  type ProfileActionState,
} from "@/lib/actions/profile";
import { saveEmailPrefsAction } from "@/lib/actions/social";

const initialState: ProfileActionState = {};

function ActionMessage({ state }: { state: ProfileActionState }) {
  if (!state.error && !state.success) return null;
  return (
    <p className={`mt-3 text-sm ${state.error ? "text-rose-200" : "text-[var(--text-soft)]"}`} role="status" aria-live="polite">
      {state.error ?? state.success}
    </p>
  );
}

export function ProfileSettingsForm({
  profile,
  isAdult,
}: {
  profile: {
    display_name: string | null;
    bio: string | null;
    show_mature: boolean;
    daily_goal_words: number;
    reader_settings: unknown;
  };
  isAdult: boolean;
}) {
  const [state, action, pending] = useActionState(saveProfileAction, initialState);
  const settings = (profile.reader_settings ?? {}) as Record<string, unknown>;
  return (
    <form action={action} className="space-y-5">
      <label className="block text-sm font-medium">
        Display name
        <GlassInput className="mt-2" name="displayName" required minLength={2} maxLength={60} defaultValue={profile.display_name ?? ""} />
      </label>
      <label className="block text-sm font-medium">
        About you
        <GlassTextarea className="mt-2" name="bio" maxLength={500} placeholder="A few words about what you love to read." defaultValue={profile.bio ?? ""} />
      </label>
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input
          className="size-5 accent-[var(--violet)]"
          type="checkbox"
          name="showMature"
          defaultChecked={profile.show_mature && isAdult}
          disabled={!isAdult}
        />
        Show mature stories
        {!isAdult && <span className="text-xs text-[var(--text-muted)]">Available to readers aged 18+</span>}
      </label>
      <fieldset className="space-y-4 border-t border-white/10 pt-5">
        <legend className="font-[family-name:var(--font-playfair)] text-xl font-semibold">Reading defaults</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">
            Daily word goal
            <GlassInput className="mt-2" type="number" name="dailyGoalWords" min={100} max={20000} step={100} defaultValue={profile.daily_goal_words} required />
          </label>
          <label className="block text-sm font-medium">
            Page theme
            <select className="glass-select mt-2" name="readerTheme" defaultValue={String(settings.theme ?? "midnight")}>
              <option value="midnight">Midnight Violet</option>
              <option value="light">Lavender Paper</option>
              <option value="sepia">Sepia Hearth</option>
            </select>
          </label>
          <label className="block text-sm font-medium">
            Text size
            <select className="glass-select mt-2" name="fontSize" defaultValue={String(settings.fontSize ?? 18)}>
              {[14, 16, 18, 20, 22, 24, 26].map((size) => <option key={size} value={size}>{size}px</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Font
            <select className="glass-select mt-2" name="fontFamily" defaultValue={String(settings.fontFamily ?? "serif")}>
              <option value="serif">Serif</option>
              <option value="sans-serif">Sans serif</option>
            </select>
          </label>
          <label className="block text-sm font-medium sm:col-span-2">
            Line spacing
            <select className="glass-select mt-2" name="lineHeight" defaultValue={String(settings.lineHeight ?? 1.75)}>
              <option value="1.4">Compact</option>
              <option value="1.6">Comfortable</option>
              <option value="1.75">Relaxed</option>
              <option value="2">Wide</option>
            </select>
          </label>
        </div>
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <GlowButton type="submit" loading={pending}>Save profile</GlowButton>
        <ActionMessage state={state} />
      </div>
    </form>
  );
}

export function UsernameForm({ username }: { username: string }) {
  const [state, action, pending] = useActionState(changeUsernameAction, initialState);
  return (
    <form action={action} className="mt-4">
      <label className="block text-sm font-medium">
        Username
        <span className="mt-2 flex items-center rounded-full border border-[var(--glass-border)] bg-white/5 px-4 focus-within:border-[var(--gold)]">
          <span className="text-[var(--text-muted)]">@</span>
          <input className="min-h-11 min-w-0 flex-1 bg-transparent px-2 text-[var(--text)] outline-none" name="username" autoCapitalize="none" autoComplete="username" minLength={3} maxLength={24} pattern="[A-Za-z0-9_]{3,24}" defaultValue={username} required />
        </span>
      </label>
      <p className="mt-2 text-xs text-[var(--text-muted)]">Usernames can be changed once every 30 days.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <GlowButton type="submit" variant="glass" loading={pending}>Change username</GlowButton>
        <ActionMessage state={state} />
      </div>
    </form>
  );
}

export function AvatarUpload({
  userId,
  avatarUrl,
}: {
  userId: string;
  avatarUrl: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function handleUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) {
      setMessage("Choose an image smaller than 10 MB.");
      return;
    }

    setBusy(true);
    setMessage("");
    let key: string | undefined;
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 400 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Image processing is unavailable in this browser.");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();

      const toWebp = (quality: number) => new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("The image could not be resized.")), "image/webp", quality);
      });
      let blob = await toWebp(0.82);
      if (blob.size > 1024 * 1024) blob = await toWebp(0.65);
      if (blob.size > 1024 * 1024) throw new Error("This image is still larger than 1 MB after resizing.");

      key = `${userId}/${crypto.randomUUID()}.webp`;
      const client = createClient();
      const { error: uploadError } = await client.storage.from("avatars").upload(key, blob, {
        contentType: "image/webp",
        cacheControl: "3600",
        upsert: false,
      });
      if (uploadError) throw new Error("The avatar could not be uploaded.");
      const result = await saveAvatarAction(key);
      if (result.error) {
        await client.storage.from("avatars").remove([key]);
        throw new Error(result.error);
      }
      setMessage(result.success ?? "Avatar updated.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The avatar could not be updated.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="size-20 rounded-full border border-white/20 object-cover" src={avatarUrl ?? "/avatar-default.svg"} alt="" />
      <label className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-[var(--glass-border)] bg-white/5 px-5 text-sm font-semibold transition hover:bg-white/10">
        {busy ? "Preparing image…" : "Upload avatar"}
        <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleUpload} disabled={busy} aria-label="Upload avatar image" />
      </label>
      <p className="w-full text-xs text-[var(--text-muted)]">Images are resized to 400px WebP and must be 1 MB or smaller.</p>
      {message && <p className="w-full text-sm text-[var(--text-soft)]" role="status" aria-live="polite">{message}</p>}
    </div>
  );
}

export function EmailForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState(changeEmailAction, initialState);
  return (
    <form action={action} className="mt-4">
      <label className="block text-sm font-medium">
        Email address
        <GlassInput className="mt-2" type="email" name="email" autoComplete="email" defaultValue={email} required />
      </label>
      <p className="mt-2 text-xs text-[var(--text-muted)]">You will need to confirm the new address from your inbox.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <GlowButton type="submit" variant="glass" loading={pending}>Update email</GlowButton>
        <ActionMessage state={state} />
      </div>
    </form>
  );
}

export function EmailNotificationsForm({
  preferences,
}: {
  preferences: unknown;
}) {
  const prefs = (preferences ?? {}) as Record<string, unknown>;
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(formData: FormData) {
    setBusy(true);
    setMessage("");
    const result = await saveEmailPrefsAction(formData);
    setMessage(result.error ?? result.success ?? "");
    setBusy(false);
  }

  return (
    <form action={submit} className="space-y-3">
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input className="size-5 accent-[var(--violet)]" type="checkbox" name="new_chapter" defaultChecked={prefs.new_chapter !== false} />
        New chapters from stories I follow
      </label>
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input className="size-5 accent-[var(--violet)]" type="checkbox" name="comment_reply" defaultChecked={prefs.comment_reply !== false} />
        Replies to my comments
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <GlowButton type="submit" variant="glass" loading={busy}>Save email preferences</GlowButton>
        {message && <p className="text-sm text-[var(--text-soft)]" role="status" aria-live="polite">{message}</p>}
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, initialState);
  return (
    <form action={action} className="mt-4 grid gap-4 sm:grid-cols-2">
      <label className="block text-sm font-medium">
        New password
        <GlassInput className="mt-2" type="password" name="password" minLength={8} autoComplete="new-password" required />
      </label>
      <label className="block text-sm font-medium">
        Confirm password
        <GlassInput className="mt-2" type="password" name="confirmPassword" minLength={8} autoComplete="new-password" required />
      </label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <GlowButton type="submit" variant="glass" loading={pending}>Change password</GlowButton>
        <ActionMessage state={state} />
      </div>
    </form>
  );
}

export function DeleteAccountForm() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <GlowButton type="button" variant="glass" className="border-rose-200/30 text-rose-100" onClick={() => setOpen(true)}>
        Delete account
      </GlowButton>
      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" role="presentation">
          <section className="glass w-full max-w-md p-6" role="dialog" aria-modal="true" aria-labelledby="delete-title" aria-describedby="delete-description">
            <h2 id="delete-title" className="font-[family-name:var(--font-playfair)] text-2xl font-semibold">Delete your account?</h2>
            <p id="delete-description" className="mt-3 text-sm leading-6 text-[var(--text-muted)]">
              This permanently removes your account and personal library data. This action cannot be undone.
            </p>
            <form action={deleteAccountAction} className="mt-5">
              <label className="block text-sm font-medium">
                Type DELETE to confirm
                <GlassInput className="mt-2" name="confirmation" autoComplete="off" required pattern="DELETE" />
              </label>
              <div className="mt-5 flex flex-wrap justify-end gap-3">
                <GlowButton type="button" variant="glass" onClick={() => setOpen(false)}>Keep account</GlowButton>
                <GlowButton type="submit" className="border-rose-200/40 bg-rose-950/60 text-white">Delete permanently</GlowButton>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}

export function SettingsCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <GlassCard className="p-5 sm:p-7">
      <h2 className="font-[family-name:var(--font-playfair)] text-2xl font-semibold">{title}</h2>
      {children}
    </GlassCard>
  );
}
