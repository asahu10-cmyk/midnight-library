import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const parts = token.split(":");
  if (parts.length !== 4) return new NextResponse("This unsubscribe link is invalid.", { status: 400 });
  const [userId, preference, expiresAt, signature] = parts;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const expiry = Number(expiresAt);
  if (!secret || !/^[0-9a-f-]{36}$/i.test(userId) ||
      !["new_chapter", "comment_reply"].includes(preference) ||
      !Number.isSafeInteger(expiry) || expiry < Math.floor(Date.now() / 1000)) {
    return new NextResponse("This unsubscribe link is invalid or has expired.", { status: 400 });
  }
  const expected = createHmac("sha256", secret)
    .update(`${userId}:${preference}:${expiresAt}`)
    .digest("hex");
  const actualBytes = Buffer.from(signature, "hex");
  const expectedBytes = Buffer.from(expected, "hex");
  if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) {
    return new NextResponse("This unsubscribe link is invalid.", { status: 400 });
  }

  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles")
    .select("email_prefs")
    .eq("id", userId)
    .maybeSingle();
  if (profile) {
    const prefs = profile.email_prefs as Record<string, unknown> | null;
    const { error } = await admin.from("profiles").update({
      email_prefs: { ...(prefs ?? {}), [preference]: false },
    }).eq("id", userId);
    if (error) return new NextResponse("Your preference could not be updated. Please try again.", { status: 500 });
  }
  return NextResponse.redirect(new URL("/settings?email=unsubscribed", request.url), 303);
}

export const POST = GET;
