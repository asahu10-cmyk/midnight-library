"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { dailyGoalSchema } from "@/lib/validators/stats";

export type DailyGoalActionState = {
  error?: string;
  success?: string;
};

export async function saveDailyGoalAction(
  _previous: DailyGoalActionState,
  formData: FormData,
): Promise<DailyGoalActionState> {
  const parsed = dailyGoalSchema.safeParse({
    dailyGoalWords: formData.get("dailyGoalWords"),
  });
  if (!parsed.success) {
    return { error: "Choose a goal between 100 and 20,000 words." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return { error: "Sign in to update your daily goal." };

  const { error } = await supabase
    .from("profiles")
    .update({ daily_goal_words: parsed.data.dailyGoalWords })
    .eq("id", user.id);
  if (error) {
    console.error("Daily goal update failed:", error.message);
    return { error: "Your daily goal could not be saved. Please try again." };
  }

  revalidatePath("/stats");
  revalidatePath("/");
  return { success: "Your daily goal has been saved." };
}
