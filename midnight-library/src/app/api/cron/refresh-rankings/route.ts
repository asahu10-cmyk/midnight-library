import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!secret || !supplied) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const expectedBuffer = Buffer.from(secret);
  const suppliedBuffer = Buffer.from(supplied);
  if (
    expectedBuffer.length !== suppliedBuffer.length ||
    !timingSafeEqual(expectedBuffer, suppliedBuffer)
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { error } = await createAdminClient().rpc("refresh_rankings");
  if (error) {
    console.error("Rankings refresh failed", error.message);
    return NextResponse.json({ error: "Rankings refresh failed" }, { status: 500 });
  }
  return NextResponse.json({ refreshed: true });
}
