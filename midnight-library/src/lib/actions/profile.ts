"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  avatarKeySchema,
  emailChangeSchema,
  passwordChangeSchema,
  profileIdSchema,
  profileReportSchema,
  profileSettingsSchema,
  usernameChangeSchema,
} from "@/lib/validators/profile";

export type ProfileActionState = { error?: string; success?: string };

async function requireUser() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  return { supabase, user };
}

function ageOnDate(date: string): number {
  const birthdate = new Date(`${date}T00:00:00Z`);
  if (!Number.isFinite(birthdate.getTime())) return -1;
  const now = new Date();
  let age = now.getUTCFullYear() - birthdate.getUTCFullYear();
  if (
    now.getUTCMonth() < birthdate.getUTCMonth() ||
    (now.getUTCMonth() === birthdate.getUTCMonth() && now.getUTCDate() < birthdate.getUTCDate())
  ) age--;
  return age;
}

export async function saveProfileAction(
  _previous: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const parsed = profileSettingsSchema.safeParse({
    displayName: formData.get("displayName"),
    bio: formData.get("bio"),
    showMature: formData.get("showMature") === "on",
    dailyGoalWords: Number(formData.get("dailyGoalWords")),
    readerTheme: formData.get("readerTheme"),
    fontSize: Number(formData.get("fontSize")),
    fontFamily: formData.get("fontFamily"),
    lineHeight: Number(formData.get("lineHeight")),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check your profile details." };

  const current = await requireUser();
  if (!current) return { error: "Sign in to update your profile." };

  const admin = createAdminClient();
  const { data: existing, error: profileError } = await admin
    .from("profiles")
    .select("birthdate")
    .eq("id", current.user.id)
    .maybeSingle();
  if (profileError || !existing) return { error: "Your profile could not be found." };
  if (parsed.data.showMature && (!existing.birthdate || ageOnDate(existing.birthdate) < 18)) {
    return { error: "Mature stories are available only to readers aged 18 or older." };
  }

  const { error } = await admin.from("profiles").update({
    display_name: parsed.data.displayName,
    bio: parsed.data.bio || null,
    show_mature: parsed.data.showMature,
    daily_goal_words: parsed.data.dailyGoalWords,
    reader_settings: {
      theme: parsed.data.readerTheme,
      fontSize: parsed.data.fontSize,
      fontFamily: parsed.data.fontFamily,
      lineHeight: parsed.data.lineHeight,
    },
  }).eq("id", current.user.id);
  if (error) return { error: "Your profile could not be saved. Please try again." };

  revalidatePath("/settings");
  revalidatePath("/", "layout");
  return { success: "Your profile and reading preferences are saved." };
}

export async function changeUsernameAction(
  _previous: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const parsed = usernameChangeSchema.safeParse({ username: formData.get("username") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Enter a valid username." };

  const current = await requireUser();
  if (!current) return { error: "Sign in to change your username." };

  const username = parsed.data.username.toLowerCase();
  const admin = createAdminClient();
  const { data: existing, error: profileError } = await admin
    .from("profiles")
    .select("username,username_changed_at")
    .eq("id", current.user.id)
    .maybeSingle();
  if (profileError || !existing) return { error: "Your profile could not be found." };
  if (existing.username.toLowerCase() === username) return { success: "That is already your username." };

  const now = new Date();
  const cutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
  if (existing.username_changed_at && new Date(existing.username_changed_at).getTime() > Date.parse(cutoff)) {
    const availableAt = new Date(existing.username_changed_at);
    availableAt.setUTCDate(availableAt.getUTCDate() + 30);
    return { error: `You can change your username again on ${availableAt.toLocaleDateString("en", { dateStyle: "long", timeZone: "UTC" })}.` };
  }

  let update = admin
    .from("profiles")
    .update({ username, username_changed_at: now.toISOString() })
    .eq("id", current.user.id);
  update = existing.username_changed_at
    ? update.lte("username_changed_at", cutoff)
    : update.is("username_changed_at", null);
  const { data, error } = await update.select("id").maybeSingle();
  if (error?.code === "23505") return { error: "That username is already taken." };
  if (error) return { error: "Your username could not be changed. Please try again." };
  if (!data) return { error: "Your username was changed recently. Try again after 30 days." };

  revalidatePath("/settings");
  revalidatePath("/u/[username]", "page");
  return { success: "Your username has been changed." };
}

export async function changeEmailAction(
  _previous: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const parsed = emailChangeSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Enter a valid email." };
  const current = await requireUser();
  if (!current) return { error: "Sign in to change your email." };
  if (parsed.data.email.toLowerCase() === current.user.email?.toLowerCase()) {
    return { error: "That is already your email address." };
  }

  const { error } = await current.supabase.auth.updateUser({ email: parsed.data.email });
  if (error) return { error: "The email change could not be started. Please try again." };
  return { success: "Check your inbox to confirm the new email address." };
}

export async function changePasswordAction(
  _previous: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const parsed = passwordChangeSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check your password." };
  const current = await requireUser();
  if (!current) return { error: "Sign in to change your password." };
  const { error } = await current.supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: "The password could not be changed. Please try again." };
  return { success: "Your password has been changed." };
}

export async function saveAvatarAction(key: string): Promise<ProfileActionState> {
  const parsed = avatarKeySchema.safeParse(key);
  if (!parsed.success) return { error: "Choose a valid avatar image." };
  const current = await requireUser();
  if (!current) return { error: "Sign in to update your avatar." };

  const [ownerId] = parsed.data.split("/");
  if (ownerId !== current.user.id) return { error: "That avatar does not belong to your account." };
  const { data: file } = await current.supabase.storage.from("avatars").list(ownerId, {
    search: parsed.data.split("/")[1],
  });
  if (!file?.some((item) => `${ownerId}/${item.name}` === parsed.data)) {
    return { error: "The uploaded avatar could not be found." };
  }

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("avatar_url")
    .eq("id", current.user.id)
    .maybeSingle();
  const oldKey = profile?.avatar_url?.match(/\/storage\/v1\/object\/public\/avatars\/([^?]+)$/)?.[1];
  const { data: publicUrl } = current.supabase.storage.from("avatars").getPublicUrl(parsed.data);
  const { error } = await admin
    .from("profiles")
    .update({ avatar_url: publicUrl.publicUrl })
    .eq("id", current.user.id);
  if (error) return { error: "Your avatar could not be saved." };

  if (oldKey && oldKey.startsWith(`${current.user.id}/`) && oldKey !== parsed.data) {
    await current.supabase.storage.from("avatars").remove([oldKey]);
  }
  revalidatePath("/settings");
  revalidatePath("/u/[username]", "page");
  revalidatePath("/", "layout");
  return { success: "Your avatar has been updated." };
}

export async function toggleFollowAction(
  targetId: string,
): Promise<{ following: boolean; error?: string }> {
  const current = await requireUser();
  if (!current) return { following: false, error: "Sign in to follow readers." };
  if (!profileIdSchema.safeParse(targetId).success) return { following: false, error: "This profile is no longer available." };
  if (targetId === current.user.id) return { following: false, error: "You cannot follow yourself." };

  const { data: target } = await current.supabase
    .from("profiles")
    .select("id,username")
    .eq("id", targetId)
    .maybeSingle();
  if (!target) return { following: false, error: "This profile is no longer available." };

  const { data: existing, error: lookupError } = await current.supabase
    .from("follows")
    .select("follower_id")
    .eq("follower_id", current.user.id)
    .eq("followee_id", target.id)
    .maybeSingle();
  if (lookupError) return { following: false, error: "Follow status could not be checked." };

  if (existing) {
    const { error } = await current.supabase.from("follows")
      .delete()
      .eq("follower_id", current.user.id)
      .eq("followee_id", target.id);
    if (error) return { following: true, error: "You could not unfollow this reader." };
    revalidatePath(`/u/${target.username}`);
    return { following: false };
  }

  const { error } = await current.supabase.from("follows").insert({
    follower_id: current.user.id,
    followee_id: target.id,
  });
  if (error && error.code !== "23505") return { following: false, error: "You could not follow this reader." };
  revalidatePath(`/u/${target.username}`);
  return { following: true };
}

export async function reportProfileAction(
  _previous: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const parsed = profileReportSchema.safeParse({
    targetId: formData.get("targetId"),
    reason: formData.get("reason"),
    note: formData.get("note") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Choose a report reason." };
  const current = await requireUser();
  if (!current) return { error: "Sign in to report a profile." };
  if (parsed.data.targetId === current.user.id) return { error: "You cannot report your own profile." };
  const { data: target } = await current.supabase
    .from("profiles")
    .select("id")
    .eq("id", parsed.data.targetId)
    .maybeSingle();
  if (!target) return { error: "This profile is no longer available." };

  const { error } = await current.supabase.from("reports").insert({
    reporter_id: current.user.id,
    target_type: "profile",
    target_id: parsed.data.targetId,
    reason: parsed.data.reason,
    note: parsed.data.note || null,
  });
  if (error?.code === "23505") return { success: "You have already reported this profile." };
  if (error) return { error: "Your report could not be submitted. Please try again." };
  return { success: "Thank you. The report has been sent to the moderation team." };
}

export async function deleteAccountAction(formData: FormData): Promise<void> {
  const current = await requireUser();
  if (!current) redirect("/login");
  if (formData.get("confirmation") !== "DELETE") return;

  const admin = createAdminClient();
  for (const bucket of ["avatars", "covers"] as const) {
    const { data: files, error: listError } = await admin.storage
      .from(bucket)
      .list(current.user.id, { limit: 1000 });
    if (listError) throw new Error("Your uploaded images could not be removed. Please try again.");
    const objectKeys = (files ?? [])
      .filter((file) => file.id)
      .map((file) => `${current.user.id}/${file.name}`);
    if (objectKeys.length) {
      const { error: removeError } = await admin.storage.from(bucket).remove(objectKeys);
      if (removeError) throw new Error("Your uploaded images could not be removed. Please try again.");
    }
  }
  const { error } = await admin.auth.admin.deleteUser(current.user.id);
  if (error) throw new Error("Your account could not be deleted. Please try again.");
  await current.supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
