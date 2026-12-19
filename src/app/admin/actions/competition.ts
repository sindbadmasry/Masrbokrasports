"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireActionPermission } from "@/lib/auth/session";
import { getServerClient } from "@/lib/supabase/server";
import { revalidatePublicSite } from "@/lib/admin/revalidate";
import type { AdminResult } from "./resources";

const uuid = z.uuid();
const standingSchema = z.object({
  group_name: z.string().trim().max(20).nullable().optional(),
  points_adjustment: z.coerce.number().int().min(-100).max(100),
  adjustment_note: z.string().trim().max(200).nullable().optional(),
});

async function guard() {
  try {
    await requireActionPermission("competitions.manage");
    return null;
  } catch {
    return { ok: false as const, error: "ليست لديك صلاحية إدارة البطولات" };
  }
}

function finish(competitionId: string, error: { code?: string } | null): AdminResult {
  if (error) {
    console.error("[standings]", error);
    return { ok: false, error: error.code === "23505" ? "الفريق مضاف بالفعل" : "تعذر الحفظ" };
  }
  revalidatePublicSite();
  revalidatePath(`/admin/competitions/${competitionId}`);
  return { ok: true };
}

export async function addStandingTeamAction(competitionId: string, teamIds: string[]): Promise<AdminResult> {
  const denied = await guard();
  if (denied) return denied;
  const ids = z.array(uuid).min(1).max(64).safeParse(teamIds);
  if (!uuid.safeParse(competitionId).success || !ids.success) return { ok: false, error: "اختر فريقًا واحدًا على الأقل" };
  const db = await getServerClient();
  const { error } = await db.from("standings").upsert(
    ids.data.map((team_id) => ({ competition_id: competitionId, team_id })),
    { onConflict: "competition_id,team_id", ignoreDuplicates: true },
  );
  return finish(competitionId, error);
}

export async function updateStandingAction(competitionId: string, teamId: string, input: z.input<typeof standingSchema>): Promise<AdminResult> {
  const denied = await guard();
  if (denied) return denied;
  const parsed = standingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "قيم غير صالحة (تعديل النقاط بين -100 و 100)" };
  const db = await getServerClient();
  const { error } = await db
    .from("standings")
    .update({ group_name: parsed.data.group_name || null, points_adjustment: parsed.data.points_adjustment, adjustment_note: parsed.data.adjustment_note || null })
    .eq("competition_id", competitionId)
    .eq("team_id", teamId);
  return finish(competitionId, error);
}

export async function removeStandingTeamAction(competitionId: string, teamId: string): Promise<AdminResult> {
  const denied = await guard();
  if (denied) return denied;
  const db = await getServerClient();
  const { error } = await db.from("standings").delete().eq("competition_id", competitionId).eq("team_id", teamId);
  return finish(competitionId, error);
}
