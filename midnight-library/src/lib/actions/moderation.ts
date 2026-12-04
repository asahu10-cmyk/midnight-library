"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getModeratorContext } from "@/lib/supabase/moderation";

const reportActionSchema = z.object({
  reportId: z.uuid(),
  action: z.enum(["dismiss", "hide", "unpublish", "delete", "warn", "suspend"]),
  note: z.string().trim().max(1000).default(""),
  suspendDays: z.coerce.number().int().min(1).max(365).optional(),
});

const userIdSchema = z.uuid();

async function notifyUser(
  admin: NonNullable<Awaited<ReturnType<typeof getModeratorContext>>>["admin"],
  userId: string,
  actorId: string,
  message: string,
) {
  const { error } = await admin.from("notifications").insert({
    user_id: userId,
    actor_id: actorId,
    type: "moderation",
    message,
  });
  return !error;
}

export async function reviewReportAction(formData: FormData) {
  const current = await getModeratorContext();
  if (!current) return { error: "Moderator access is required." };
  const suspendDays = formData.get("suspendDays");
  const parsed = reportActionSchema.safeParse({
    reportId: formData.get("reportId"),
    action: formData.get("action"),
    note: formData.get("note") ?? "",
    suspendDays: suspendDays === null || suspendDays === "" ? undefined : suspendDays,
  });
  if (!parsed.success) return { error: "Choose a valid moderation action." };

  const { admin, user, role } = current;
  const { data: report } = await admin
    .from("reports")
    .select("id,target_type,target_id,reason,status")
    .eq("id", parsed.data.reportId)
    .eq("status", "pending")
    .maybeSingle();
  if (!report) return { error: "This report has already been reviewed." };

  let authorId: string | null = null;
  let storyId: string | null = null;
  if (report.target_type === "story") {
    const { data } = await admin.from("stories").select("id,author_id").eq("id", report.target_id).maybeSingle();
    if (data) ({ id: storyId, author_id: authorId } = data);
  } else if (report.target_type === "chapter") {
    const { data: chapter } = await admin.from("chapters").select("id,story_id").eq("id", report.target_id).maybeSingle();
    if (chapter) {
      storyId = chapter.story_id;
      const { data: story } = await admin.from("stories").select("author_id").eq("id", storyId).maybeSingle();
      authorId = story?.author_id ?? null;
    }
  } else if (report.target_type === "comment") {
    const { data: comment } = await admin.from("comments").select("id,user_id,chapter_id").eq("id", report.target_id).maybeSingle();
    if (comment) {
      const { data: chapter } = await admin.from("chapters").select("story_id").eq("id", comment.chapter_id).maybeSingle();
      storyId = chapter?.story_id ?? null;
      authorId = comment.user_id;
    }
  } else {
    authorId = report.target_id;
  }
  if (!authorId) return { error: "The reported content is no longer available." };

  const targetIsProfile = report.target_type === "profile";
  const { data: profile } = await admin.from("profiles").select("role").eq("id", authorId).maybeSingle();
  if (!profile) return { error: "The reported account is no longer available." };
  if (
    (parsed.data.action === "suspend" || parsed.data.action === "delete") &&
    profile.role !== "reader" &&
    profile.role !== "writer" &&
    role !== "admin"
  ) {
    return { error: "Only an administrator can moderate a staff account." };
  }
  if (targetIsProfile && ["hide", "unpublish", "delete"].includes(parsed.data.action)) {
    return { error: "Choose warn or suspend for a profile report." };
  }

  let logNote = parsed.data.note || null;
  let notificationMessage = "The moderation team reviewed a report involving your account or content.";
  if (parsed.data.action === "dismiss") {
    const { error } = await admin.from("reports").update({
      status: "dismissed",
      handled_by: user.id,
    }).eq("id", report.id).eq("status", "pending");
    if (error) return { error: "The report could not be dismissed." };
    notificationMessage = "A report involving your content was reviewed and dismissed.";
  } else {
    if (parsed.data.action === "hide") {
      if (report.target_type === "comment") {
        const { error } = await admin.from("comments")
          .update({ is_hidden: true, hidden_by_reports: false })
          .eq("id", report.target_id);
        if (error) return { error: "The comment could not be hidden." };
      } else if (storyId) {
        const { error } = await admin.from("stories").update({ is_hidden: true }).eq("id", storyId);
        if (error) return { error: "The story could not be hidden." };
      }
    } else if (parsed.data.action === "unpublish") {
      if (!storyId) return { error: "This report has no story to unpublish." };
      const { error } = await admin.from("stories").update({ is_published: false }).eq("id", storyId);
      if (error) return { error: "The story could not be unpublished." };
      notificationMessage = "Your story has been unpublished while the moderation team reviews a report.";
    } else if (parsed.data.action === "delete") {
      if (report.target_type === "story") {
        const { error } = await admin.from("stories").delete().eq("id", report.target_id);
        if (error) return { error: "The story could not be deleted." };
      } else if (report.target_type === "chapter") {
        const { error } = await admin.from("chapters").delete().eq("id", report.target_id);
        if (error) return { error: "The chapter could not be deleted." };
      } else if (report.target_type === "comment") {
        const { error } = await admin.from("comments").delete().eq("id", report.target_id);
        if (error) return { error: "The comment could not be deleted." };
      }
      notificationMessage = "Content associated with a report was removed by the moderation team.";
    } else if (parsed.data.action === "warn") {
      notificationMessage = "The moderation team reviewed a report and issued an account warning.";
    } else {
      const days = parsed.data.suspendDays;
      if (!days) return { error: "Choose a suspension length from 1 to 365 days." };
      const suspendedUntil = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
      const { error } = await admin.from("profiles").update({ suspended_until: suspendedUntil }).eq("id", authorId);
      if (error) return { error: "The account could not be suspended." };
      logNote = [logNote, `Suspended for ${days} days.`].filter(Boolean).join(" ") || null;
      notificationMessage = `Your account has been suspended for ${days} days following a moderation review.`;
    }

    const { error: reportError } = await admin.from("reports").update({
      status: "actioned",
      handled_by: user.id,
    }).eq("id", report.id).eq("status", "pending");
    if (reportError) return { error: "The report was handled, but its queue status could not be updated." };
  }

  const { error: logError } = await admin.from("moderation_actions").insert({
    moderator_id: user.id,
    target_type: report.target_type,
    target_id: report.target_id,
    action: parsed.data.action,
    note: logNote,
  });
  if (logError) return { error: "The action was applied, but its audit record could not be saved." };
  const notified = await notifyUser(admin, authorId, user.id, notificationMessage);
  if (!notified) return { error: "The action was recorded, but the author could not be notified." };

  revalidatePath("/admin");
  revalidatePath("/admin/reports");
  revalidatePath("/admin/dmca");
  revalidatePath("/browse");
  revalidatePath("/story/[slug]", "page");
  revalidatePath("/read/[storySlug]/[chapterNumber]", "page");
  revalidatePath("/u/[username]", "page");
  return { success: "Moderation action recorded." };
}

export async function setUserRoleAction(formData: FormData) {
  const current = await getModeratorContext();
  if (!current || current.role !== "admin") return { error: "Administrator access is required." };
  const userId = formData.get("userId");
  const role = formData.get("role");
  if (!userIdSchema.safeParse(userId).success || !["reader", "writer", "moderator", "admin"].includes(String(role))) {
    return { error: "Choose a valid user role." };
  }
  if (userId === current.user.id) return { error: "You cannot change your own administrator role." };

  const { data: target } = await current.admin.from("profiles")
    .select("id,role")
    .eq("id", String(userId))
    .maybeSingle();
  if (!target) return { error: "The user could not be found." };
  const { error } = await current.admin.from("profiles")
    .update({ role: role as "reader" | "writer" | "moderator" | "admin" })
    .eq("id", target.id);
  if (error) return { error: "The user's role could not be changed." };
  const { error: logError } = await current.admin.from("moderation_actions").insert({
    moderator_id: current.user.id,
    target_type: "profile",
    target_id: target.id,
    action: "role_change",
    note: `Changed role from ${target.role} to ${role}.`,
  });
  if (logError) return { error: "The role was changed, but the audit record could not be saved." };
  await notifyUser(current.admin, target.id, current.user.id, `Your account role is now ${role}.`);
  revalidatePath("/admin/users");
  return { success: "User role updated." };
}

export async function setUserSuspensionAction(formData: FormData) {
  const current = await getModeratorContext();
  if (!current) return { error: "Moderator access is required." };
  const userId = formData.get("userId");
  const days = z.coerce.number().int().min(0).max(365).safeParse(formData.get("days"));
  if (!userIdSchema.safeParse(userId).success || !days.success) return { error: "Choose a valid suspension length." };
  if (userId === current.user.id) return { error: "You cannot suspend your own account." };

  const { data: target } = await current.admin.from("profiles")
    .select("id,role")
    .eq("id", String(userId))
    .maybeSingle();
  if (!target) return { error: "The user could not be found." };
  if (target.role !== "reader" && target.role !== "writer" && current.role !== "admin") {
    return { error: "Only an administrator can suspend a staff account." };
  }
  const suspendedUntil = days.data === 0
    ? null
    : new Date(Date.now() + days.data * 24 * 60 * 60 * 1000).toISOString();
  const { error } = await current.admin.from("profiles")
    .update({ suspended_until: suspendedUntil })
    .eq("id", target.id);
  if (error) return { error: "The suspension could not be updated." };
  const action = days.data === 0 ? "unsuspend" : "suspend";
  const note = days.data === 0 ? "Suspension lifted." : `Suspended for ${days.data} days.`;
  const { error: logError } = await current.admin.from("moderation_actions").insert({
    moderator_id: current.user.id,
    target_type: "profile",
    target_id: target.id,
    action,
    note,
  });
  if (logError) return { error: "The suspension was updated, but the audit record could not be saved." };
  await notifyUser(current.admin, target.id, current.user.id,
    days.data === 0 ? "Your account suspension has been lifted." : `Your account has been suspended for ${days.data} days.`);
  revalidatePath("/admin/users");
  revalidatePath("/admin");
  return { success: days.data === 0 ? "Suspension lifted." : "User suspended." };
}

export async function toggleFeaturedAction(formData: FormData) {
  const current = await getModeratorContext();
  if (!current) return { error: "Moderator access is required." };
  const storyId = formData.get("storyId");
  const featured = formData.get("featured");
  if (!userIdSchema.safeParse(storyId).success || (featured !== "true" && featured !== "false")) {
    return { error: "Choose a valid featured story." };
  }
  const { data: story } = await current.admin.from("stories")
    .select("id,author_id,is_featured,title")
    .eq("id", String(storyId))
    .eq("is_published", true)
    .maybeSingle();
  if (!story) return { error: "Only published stories can be featured." };
  const nextFeatured = featured === "true";
  const { error } = await current.admin.from("stories")
    .update({ is_featured: nextFeatured })
    .eq("id", story.id);
  if (error) return { error: "The featured status could not be changed." };
  const { error: logError } = await current.admin.from("moderation_actions").insert({
    moderator_id: current.user.id,
    target_type: "story",
    target_id: story.id,
    action: nextFeatured ? "feature" : "unfeature",
    note: null,
  });
  if (logError) return { error: "The story was updated, but the audit record could not be saved." };
  await notifyUser(current.admin, story.author_id, current.user.id,
    nextFeatured ? `“${story.title}” was selected for Editor's Picks.` : `“${story.title}” is no longer featured.`);
  revalidatePath("/admin/featured");
  revalidatePath("/");
  revalidatePath("/browse");
  return { success: "Featured stories updated." };
}
