import "server-only";

import { createHmac } from "node:crypto";
import { render } from "@react-email/render";
import { Resend } from "resend";
import { SocialNotificationEmail } from "@/lib/email/templates";
import { createAdminClient } from "@/lib/supabase/admin";

type Preference = "new_chapter" | "comment_reply";

function baseUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

function unsubscribeLink(userId: string, preference: Preference) {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) return `${baseUrl()}/settings`;
  const expiresAt = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 90;
  const payload = `${userId}:${preference}:${expiresAt}`;
  const signature = createHmac("sha256", secret).update(payload).digest("hex");
  return `${baseUrl()}/api/email/unsubscribe?token=${encodeURIComponent(`${payload}:${signature}`)}`;
}

async function sendEmail({
  userId,
  email,
  preference,
  heading,
  message,
  storyTitle,
  chapterTitle,
  href,
}: {
  userId: string;
  email: string;
  preference: Preference;
  heading: string;
  message: string;
  storyTitle: string;
  chapterTitle: string;
  href: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from || from.includes("example.com")) return;
  const resend = new Resend(apiKey);
  const html = await render(
    <SocialNotificationEmail
      heading={heading}
      message={message}
      storyTitle={storyTitle}
      chapterTitle={chapterTitle}
      href={`${baseUrl()}${href}`}
      unsubscribeHref={unsubscribeLink(userId, preference)}
    />,
  );
  const { error } = await resend.emails.send({
    from,
    to: email,
    subject: heading,
    html,
    headers: {
      "List-Unsubscribe": `<${unsubscribeLink(userId, preference)}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  });
  if (error) console.error("Social notification email was not sent:", error.name);
}

async function userEmailAndPrefs(userId: string, preference: Preference) {
  const admin = createAdminClient();
  const [{ data: profile }, { data: auth }] = await Promise.all([
    admin.from("profiles").select("email_prefs").eq("id", userId).maybeSingle(),
    admin.auth.admin.getUserById(userId),
  ]);
  const prefs = profile?.email_prefs as Partial<Record<Preference, boolean>> | null;
  const email = auth.user?.email;
  return prefs?.[preference] !== false && email ? email : null;
}

export async function sendNewChapterEmails(chapterId: string) {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM || process.env.EMAIL_FROM.includes("example.com")) return;
  const admin = createAdminClient();
  const { data: chapter } = await admin.from("chapters")
    .select("id,number,title,story_id,stories(id,title,slug,author_id)")
    .eq("id", chapterId)
    .maybeSingle();
  const story = Array.isArray(chapter?.stories) ? chapter.stories[0] : chapter?.stories;
  if (!chapter || !story) return;
  const { data: followers } = await admin.from("story_follows")
    .select("user_id")
    .eq("story_id", story.id)
    .neq("user_id", story.author_id)
    .limit(500);
  for (let i = 0; i < (followers ?? []).length; i += 10) {
    await Promise.all((followers ?? []).slice(i, i + 10).map(async ({ user_id }) => {
      const email = await userEmailAndPrefs(user_id, "new_chapter");
      if (!email) return;
      try {
        await sendEmail({
          userId: user_id,
          email,
          preference: "new_chapter",
          heading: "A new chapter is waiting",
          message: `A new chapter of ${story.title} has been published.`,
          storyTitle: story.title,
          chapterTitle: `Chapter ${chapter.number}: ${chapter.title}`,
          href: `/read/${story.slug}/${chapter.number}`,
        });
      } catch (error) {
        console.error("New chapter email could not be sent:", error instanceof Error ? error.message : "unknown error");
      }
    }));
  }
}

export async function sendReplyEmail(commentId: string) {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM || process.env.EMAIL_FROM.includes("example.com")) return;
  const admin = createAdminClient();
  const { data: comment } = await admin.from("comments")
    .select("id,parent_id,chapter_id,user_id,chapters(number,title,story_id,stories(title,slug))")
    .eq("id", commentId)
    .maybeSingle();
  if (!comment?.parent_id) return;
  const { data: parent } = await admin.from("comments")
    .select("user_id")
    .eq("id", comment.parent_id)
    .maybeSingle();
  if (!parent || parent.user_id === comment.user_id) return;
  const email = await userEmailAndPrefs(parent.user_id, "comment_reply");
  if (!email) return;
  const chapter = Array.isArray(comment.chapters) ? comment.chapters[0] : comment.chapters;
  const story = Array.isArray(chapter?.stories) ? chapter.stories[0] : chapter?.stories;
  if (!chapter || !story) return;
  await sendEmail({
    userId: parent.user_id,
    email,
    preference: "comment_reply",
    heading: "Someone replied to your comment",
    message: "A reader has replied to your comment.",
    storyTitle: story.title,
    chapterTitle: `Chapter ${chapter.number}: ${chapter.title}`,
    href: `/read/${story.slug}/${chapter.number}`,
  });
}
