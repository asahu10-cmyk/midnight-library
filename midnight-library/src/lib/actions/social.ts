"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { emailPrefsSchema } from "@/lib/validators/social";

export async function saveEmailPrefsAction(formData: FormData) {
  const parsed = emailPrefsSchema.safeParse({
    new_chapter: formData.get("new_chapter") === "on",
    comment_reply: formData.get("comment_reply") === "on",
  });
  if (!parsed.success) return { error: "Choose valid email preferences." };
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { error: "Sign in to update email preferences." };
  const { error } = await supabase.from("profiles")
    .update({ email_prefs: parsed.data })
    .eq("id", user.id);
  if (error) return { error: "Email preferences could not be saved." };
  revalidatePath("/settings");
  return { success: "Email preferences saved." };
}

export async function markNotificationReadAction(notificationId: string): Promise<void> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return;
  const { error } = await supabase.from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .eq("user_id", user.id)
    .is("read_at", null);
  if (error) return;
  revalidatePath("/notifications");
  revalidatePath("/", "layout");
}

export async function markAllNotificationsReadAction(): Promise<void> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return;
  const { error } = await supabase.from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("read_at", null);
  if (error) return;
  revalidatePath("/notifications");
  revalidatePath("/", "layout");
}
