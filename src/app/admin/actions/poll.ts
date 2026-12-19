"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireActionPermission } from "@/lib/auth/session";
import { getServerClient } from "@/lib/supabase/server";
import { revalidatePublicSite } from "@/lib/admin/revalidate";
import type { AdminResult } from "./resources";

const optionSchema = z
  .object({
    label_ar: z.string().trim().max(120).nullable().optional(),
    label_en: z.string().trim().max(120).nullable().optional(),
    player_id: z.union([z.uuid(), z.literal(""), z.null()]).optional(),
    sort_order: z.coerce.number().int().min(0).max(1000),
  })
  .refine((o) => o.label_ar || o.player_id, { message: "أدخل نص الخيار أو اختر لاعبًا" });

async function guard() {
  try {
    await requireActionPermission("polls.manage");
    return null;
  } catch {
    return { ok: false as const, error: "ليست لديك صلاحية إدارة التصويتات" };
  }
}

function finish(pollId: string, error: { code?: string } | null): AdminResult {
  if (error) {
    console.error("[poll]", error);
    return { ok: false, error: error.code === "23503" ? "لا يمكن حذف خيار عليه أصوات. صفّر الأصوات أولًا." : "تعذر الحفظ" };
  }
  revalidatePublicSite();
  revalidatePath(`/admin/polls/${pollId}`);
  return { ok: true };
}

export async function savePollOptionAction(pollId: string, optionId: string | null, input: z.input<typeof optionSchema>): Promise<AdminResult> {
  const denied = await guard();
  if (denied) return denied;
  const parsed = optionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "قيم غير صالحة" };
  const row = { ...parsed.data, player_id: parsed.data.player_id || null, label_ar: parsed.data.label_ar || null, label_en: parsed.data.label_en || null };
  const db = await getServerClient();
  const { error } = optionId
    ? await db.from("poll_options").update(row).eq("id", optionId).eq("poll_id", pollId)
    : await db.from("poll_options").insert({ ...row, poll_id: pollId });
  return finish(pollId, error);
}

export async function deletePollOptionAction(pollId: string, optionId: string): Promise<AdminResult> {
  const denied = await guard();
  if (denied) return denied;
  const db = await getServerClient();
  const { error } = await db.from("poll_options").delete().eq("id", optionId).eq("poll_id", pollId);
  return finish(pollId, error);
}

export async function resetPollVotesAction(pollId: string): Promise<AdminResult> {
  const denied = await guard();
  if (denied) return denied;
  const db = await getServerClient();
  const { error } = await db.from("poll_votes").delete().eq("poll_id", pollId);
  return finish(pollId, error);
}
