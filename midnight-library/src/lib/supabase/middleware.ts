import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { getSupabaseUrl } from "@/lib/supabase/url";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    getSupabaseUrl(),
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );
  const { data: auth } = await supabase.auth.getUser();
  const pathname = request.nextUrl.pathname;
  const protectedPaths = ["/library", "/notifications", "/settings", "/studio", "/stats", "/admin", "/onboarding"];
  if (protectedPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`)) && !auth.user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (auth.user) {
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", auth.user.id)
        .maybeSingle();
      if (error || !profile || !["moderator", "admin"].includes(profile.role)) {
        return new NextResponse(
          "<!doctype html><html lang=\"en\"><meta charset=\"utf-8\"><meta name=\"robots\" content=\"noindex\"><title>403 · Restricted</title><body style=\"margin:0;background:#0d0722;color:#fff;font:16px Inter,system-ui,sans-serif\"><main style=\"max-width:38rem;margin:15vh auto;padding:2rem\"><p style=\"color:#d9ceff;letter-spacing:.15em;text-transform:uppercase\">403 · Restricted</p><h1 style=\"font-family:Georgia,serif\">This room is for moderators</h1><p style=\"color:#d9ceff;line-height:1.7\">Your account does not have permission to access moderation tools.</p><a style=\"color:#efe8ff\" href=\"/\">Return to the library</a></main></body></html>",
          {
            status: 403,
            headers: {
              "content-type": "text/html; charset=utf-8",
              "cache-control": "private, no-store",
            },
          },
        );
      }
    }
  }

  const storySlug =
    pathname.match(/^\/story\/([^/]+)$/)?.[1] ??
    pathname.match(/^\/read\/([^/]+)\/[^/]+$/)?.[1];
  if (storySlug) {
    let decodedSlug: string;
    try {
      decodedSlug = decodeURIComponent(storySlug);
    } catch {
      return new NextResponse("Not found", { status: 404 });
    }
    const { data: story, error } = await supabase
      .from("stories")
      .select("id")
      .eq("slug", decodedSlug)
      .maybeSingle();
    if (!error && !story) {
      return new NextResponse("Not found", {
        status: 404,
        headers: {
          "content-type": "text/plain; charset=utf-8",
          "cache-control": "private, no-store",
          "x-robots-tag": "noindex",
        },
      });
    }
  }
  return response;
}
