import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function getModeratorContext() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;

  const admin = createAdminClient();
  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("id,role")
    .eq("id", user.id)
    .maybeSingle();
  if (
    profileError ||
    !profile ||
    (profile.role !== "moderator" && profile.role !== "admin")
  ) {
    return null;
  }
  return { admin, user, role: profile.role };
}

export async function getActiveUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("suspended_until")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile || (profile.suspended_until && Date.parse(profile.suspended_until) > Date.now())) {
    return { user, supabase, suspended: true };
  }
  return { user, supabase, suspended: false };
}
