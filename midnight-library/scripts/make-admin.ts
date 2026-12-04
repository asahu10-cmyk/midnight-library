import { createClient } from "@supabase/supabase-js";

const email = process.argv[2]?.trim().toLowerCase();
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Usage: pnpm make-admin <account-email>");
  process.exit(1);
}
if (process.env.NODE_ENV === "production" || process.env.VERCEL) {
  console.error("Run this local-only script from a trusted development environment.");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceRoleKey) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.");
  process.exit(1);
}

const supabase = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
let page = 1;
let matchingUser: { id: string; email?: string } | undefined;

while (!matchingUser) {
  const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
  if (error) throw new Error("Auth users could not be listed.");
  matchingUser = data.users.find((user) => user.email?.toLowerCase() === email);
  if (matchingUser || data.users.length < 1000) break;
  page++;
}

if (!matchingUser) {
  console.error("No account has that email address.");
  process.exit(1);
}
const { data: profile, error: lookupError } = await supabase.from("profiles")
  .select("id,role")
  .eq("id", matchingUser.id)
  .maybeSingle();
if (lookupError || !profile) throw new Error("The matching account profile could not be found.");
const { error } = await supabase.from("profiles")
  .update({ role: "admin" })
  .eq("id", profile.id);
if (error) throw new Error("The account could not be promoted.");
console.log(`Promoted the existing account to admin (previous role: ${profile.role}).`);
