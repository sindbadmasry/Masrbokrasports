"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireActionPermission } from "@/lib/auth/session";
import { getServerClient } from "@/lib/supabase/server";
import { revalidatePublicSite } from "@/lib/admin/revalidate";
import { FORMATIONS } from "@/lib/domain/formations";
import { Constants, type TablesUpdate } from "@/types/database";
import type { AdminResult } from "./resources";

const uuid = z.uuid();
const optInt = (min: number, max: number) =>
  z.preprocess((v) => (v === "" || v === null || v === undefined ? null : Number(v)), z.number().int().min(min).max(max).nullable());

async function guard() {
  try {
    await requireActionPermission("matches.manage");
    return null;
  } catch {
    return { ok: false as const, error: "ليست لديك صلاحية إدارة المباريات" };
  }
}

function done(matchId: string): AdminResult {
  revalidatePublicSite();
  revalidatePath(`/admin/matches/${matchId}`);
  return { ok: true };
}

function fail(error: { message?: string; code?: string } | null): AdminResult | null {
  if (!error) return null;
  console.error("[match]", error);
  if (error.code === "23505") return { ok: false, error: "قيمة مكررة (لاعب أو مركز مستخدم مرتين)" };
  if (error.code === "42501") return { ok: false, error: "ليست لديك صلاحية" };
  if (error.code === "23514") return { ok: false, error: "قيمة غير صالحة" };
  return { ok: false, error: "تعذر الحفظ. حاول مرة أخرى." };
}

const liveSchema = z.object({
  status: z.enum(Constants.public.Enums.match_status).optional(),
  live_minute: optInt(0, 150).optional(),
  home_score: optInt(0, 99).optional(),
  away_score: optInt(0, 99).optional(),
});

export async function updateMatchLiveAction(matchId: string, patch: z.input<typeof liveSchema>): Promise<AdminResult> {
  const denied = await guard();
  if (denied) return denied;
  if (!uuid.safeParse(matchId).success) return { ok: false, error: "مباراة غير صالحة" };
  const parsed = liveSchema.safeParse(patch);
  if (!parsed.success) return { ok: false, error: "قيم غير صالحة" };
  const values: TablesUpdate<"matches"> = { ...parsed.data };
  const db = await getServerClient();

  // Starting a match initialises the score; finishing requires one.
  if (values.status === "live" || values.status === "full_time") {
    const { data: m } = await db.from("matches").select("home_score, away_score").eq("id", matchId).maybeSingle();
    if (m && m.home_score === null && values.home_score === undefined) values.home_score = 0;
    if (m && m.away_score === null && values.away_score === undefined) values.away_score = 0;
  }
  if (values.status === "full_time" || values.status === "scheduled" || values.status === "postponed" || values.status === "cancelled") values.live_minute = null;
  if (values.status === "half_time") values.live_minute = 45;

  const { error } = await db.from("matches").update(values).eq("id", matchId);
  return fail(error) ?? done(matchId);
}

export async function syncScoreFromEventsAction(matchId: string): Promise<AdminResult> {
  const denied = await guard();
  if (denied) return denied;
  const db = await getServerClient();
  const { data, error } = await db.rpc("match_score_from_events", { p_match_id: matchId });
  if (error || !data?.[0]) return fail(error) ?? { ok: false, error: "تعذر الحساب" };
  const { error: e2 } = await db.from("matches").update({ home_score: data[0].home, away_score: data[0].away }).eq("id", matchId);
  return fail(e2) ?? done(matchId);
}

const lineupRow = z.object({
  player_id: z.union([uuid, z.literal(""), z.null()]).optional(),
  player_name: z.string().trim().max(80).optional().nullable(),
  shirt_number: optInt(1, 99),
  position_code: z.string().trim().max(6).optional().nullable(),
  slot: optInt(0, 10),
  is_starter: z.boolean(),
  is_captain: z.boolean(),
  minutes_played: optInt(0, 150),
  rating: z.preprocess((v) => (v === "" || v === null || v === undefined ? null : Number(v)), z.number().min(0).max(10).nullable()),
});

export async function saveLineupAction(
  matchId: string,
  teamId: string,
  formation: string | null,
  rows: z.input<typeof lineupRow>[],
): Promise<AdminResult> {
  const denied = await guard();
  if (denied) return denied;
  if (!uuid.safeParse(matchId).success || !uuid.safeParse(teamId).success) return { ok: false, error: "بيانات غير صالحة" };
  if (formation && !(FORMATIONS as readonly string[]).includes(formation)) return { ok: false, error: "خطة غير مدعومة" };
  const parsed = z.array(lineupRow).max(40).safeParse(rows);
  if (!parsed.success) return { ok: false, error: "تحقق من بيانات التشكيلة (الأرقام والتقييمات)" };

  const clean = parsed.data
    .map((r) => ({ ...r, player_id: r.player_id || null, player_name: r.player_name?.trim() || null }))
    .filter((r) => r.player_id || r.player_name);
  if (clean.some((r) => r.is_starter && r.slot === null)) return { ok: false, error: "حدد مركز كل لاعب أساسي في الخطة" };
  const starters = clean.filter((r) => r.is_starter);
  if (starters.length > 11) return { ok: false, error: "لا يمكن أن يتجاوز الأساسيون 11 لاعبًا" };
  const slots = starters.map((r) => r.slot);
  if (new Set(slots).size !== slots.length) return { ok: false, error: "مركز مكرر في الخطة" };
  const players = clean.map((r) => r.player_id).filter(Boolean);
  if (new Set(players).size !== players.length) return { ok: false, error: "اللاعب مكرر في التشكيلة" };
  if (clean.filter((r) => r.is_captain).length > 1) return { ok: false, error: "قائد واحد فقط" };

  const db = await getServerClient();
  const { data: match } = await db.from("matches").select("home_team_id, away_team_id").eq("id", matchId).maybeSingle();
  if (!match) return { ok: false, error: "المباراة غير موجودة" };
  const side = match.home_team_id === teamId ? "home" : match.away_team_id === teamId ? "away" : null;
  if (!side) return { ok: false, error: "الفريق ليس طرفًا في المباراة" };

  const { error } = await db.rpc("replace_match_lineup", {
    p_match_id: matchId,
    p_team_id: teamId,
    p_rows: clean.map((r) => ({ ...r, is_starter: r.is_starter, slot: r.is_starter ? r.slot : null })),
  });
  if (error) return fail(error)!;
  const { error: e2 } = await db.from("matches").update(side === "home" ? { home_formation: formation } : { away_formation: formation }).eq("id", matchId);
  return fail(e2) ?? done(matchId);
}

const eventSchema = z.object({
  type: z.enum(Constants.public.Enums.match_event_type),
  minute: z.coerce.number().int().min(0).max(150),
  extra_minute: optInt(0, 30),
  team_id: z.union([uuid, z.literal(""), z.null()]).optional(),
  player_id: z.union([uuid, z.literal(""), z.null()]).optional(),
  player_name: z.string().trim().max(80).optional().nullable(),
  related_player_id: z.union([uuid, z.literal(""), z.null()]).optional(),
  related_player_name: z.string().trim().max(80).optional().nullable(),
  detail_ar: z.string().trim().max(200).optional().nullable(),
  detail_en: z.string().trim().max(200).optional().nullable(),
});

const TEAMLESS = new Set(["kickoff", "half_time", "second_half", "full_time"]);

export async function addEventAction(matchId: string, input: Omit<z.input<typeof eventSchema>, "type"> & { type: string }): Promise<AdminResult> {
  const denied = await guard();
  if (denied) return denied;
  const parsed = eventSchema.safeParse(input);
  if (!parsed.success || !uuid.safeParse(matchId).success) return { ok: false, error: "تحقق من بيانات الحدث (الدقيقة والنوع)" };
  const e = parsed.data;
  if (!TEAMLESS.has(e.type) && !e.team_id) return { ok: false, error: "اختر الفريق" };
  const row = {
    match_id: matchId,
    type: e.type,
    minute: e.minute,
    extra_minute: e.extra_minute,
    team_id: TEAMLESS.has(e.type) ? null : e.team_id || null,
    player_id: e.player_id || null,
    player_name: e.player_id ? null : e.player_name || null,
    related_player_id: e.related_player_id || null,
    related_player_name: e.related_player_id ? null : e.related_player_name || null,
    detail_ar: e.detail_ar || null,
    detail_en: e.detail_en || null,
  };
  const db = await getServerClient();
  const { error } = await db.from("match_events").insert(row);
  return fail(error) ?? done(matchId);
}

export async function deleteEventAction(matchId: string, eventId: string): Promise<AdminResult> {
  const denied = await guard();
  if (denied) return denied;
  if (!uuid.safeParse(eventId).success) return { ok: false, error: "حدث غير صالح" };
  const db = await getServerClient();
  const { error } = await db.from("match_events").delete().eq("id", eventId).eq("match_id", matchId);
  return fail(error) ?? done(matchId);
}

const statKeys = ["possession", "shots", "shots_on_target", "corners", "fouls", "passes", "pass_accuracy", "yellow_cards", "red_cards", "offsides"] as const;
const statsSchema = z.object(Object.fromEntries(statKeys.map((k) => [k, optInt(0, k === "passes" ? 3000 : k === "possession" || k === "pass_accuracy" ? 100 : 200)])) as Record<(typeof statKeys)[number], ReturnType<typeof optInt>>);

export async function saveStatsAction(matchId: string, stats: { home: Record<string, unknown>; away: Record<string, unknown> }): Promise<AdminResult> {
  const denied = await guard();
  if (denied) return denied;
  const home = statsSchema.safeParse(stats.home);
  const away = statsSchema.safeParse(stats.away);
  if (!home.success || !away.success) return { ok: false, error: "قيم إحصائية غير صالحة" };
  const hp = home.data.possession as number | null;
  const ap = away.data.possession as number | null;
  if (hp !== null && ap !== null && hp + ap !== 100) return { ok: false, error: "مجموع الاستحواذ يجب أن يساوي 100%" };

  const db = await getServerClient();
  const { data: match } = await db.from("matches").select("home_team_id, away_team_id").eq("id", matchId).maybeSingle();
  if (!match) return { ok: false, error: "المباراة غير موجودة" };
  const { error } = await db.from("match_statistics").upsert(
    [
      { match_id: matchId, team_id: match.home_team_id, ...home.data },
      { match_id: matchId, team_id: match.away_team_id, ...away.data },
    ],
    { onConflict: "match_id,team_id" },
  );
  return fail(error) ?? done(matchId);
}
