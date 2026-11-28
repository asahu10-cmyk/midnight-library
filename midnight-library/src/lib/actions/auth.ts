"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { loginSchema, magicLinkSchema, onboardingSchema, signupSchema } from "@/lib/validators/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type AuthActionState = { error?: string };

export async function loginAction(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: "Email or password is incorrect." };
  revalidatePath("/", "layout");
  redirect("/library");
}

export async function signupAction(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const parsed = signupSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    username: formData.get("username"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { username: parsed.data.username } },
  });
  if (error) return { error: error.message };
  if (!data.user) return { error: "Sign-up could not be completed. Please try again." };

  const admin = createAdminClient();
  await admin.from("profiles").update({ username: parsed.data.username }).eq("id", data.user.id);
  revalidatePath("/", "layout");
  redirect("/onboarding");
}

export async function magicLinkAction(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const parsed = magicLinkSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const supabase = await createClient();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: { emailRedirectTo: `${siteUrl}/auth/callback` },
  });
  if (error) return { error: "The magic link could not be sent." };
  return { error: "Check your email for a sign-in link." };
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

export async function onboardingAction(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const genreIds = (formData.getAll("genres") as string[]).map(Number).filter(Number.isInteger);
  const parsed = onboardingSchema.safeParse({
    displayName: formData.get("displayName"),
    birthdate: formData.get("birthdate"),
    genres: genreIds,
    mature: formData.get("mature") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const birthDate = new Date(`${parsed.data.birthdate}T00:00:00Z`);
  const today = new Date();
  let age = today.getUTCFullYear() - birthDate.getUTCFullYear();
  const monthDiff = today.getUTCMonth() - birthDate.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getUTCDate() < birthDate.getUTCDate())) age--;
  if (age < 13) return { error: "You must be at least 13 to use Midnight Library." };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  const admin = createAdminClient();
  const { error } = await admin.from("profiles").update({
    display_name: parsed.data.displayName,
    birthdate: parsed.data.birthdate,
    show_mature: parsed.data.mature && age >= 18,
  }).eq("id", auth.user.id);
  if (error) return { error: "Your profile could not be saved." };

  await admin.from("profile_genres").delete().eq("user_id", auth.user.id);
  await admin.from("profile_genres").insert(
    parsed.data.genres.map((genreId) => ({ user_id: auth.user.id, genre_id: genreId })),
  );
  revalidatePath("/", "layout");
  redirect("/library");
}
