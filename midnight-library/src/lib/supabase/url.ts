export function getSupabaseUrl() {
  const value = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  if (/^[a-z0-9]{20}$/.test(value)) {
    return `https://${value}.supabase.co`;
  }
  return value;
}
