import "server-only";
import { cache } from "react";
import { getPublicClient } from "@/lib/supabase/public";
import { getOwnTeam } from "./matches";
import type { Tables } from "@/types/database";

export type PlayerStatRow = Tables<"player_statistics">;

export const listPlayers = cache(async () => {
  const own = await getOwnTeam();
  if (!own) return [];
  const { data } = await getPublicClient()
    .from("players")
    .select("*")
    .eq("team_id", own.id)
    .is("deleted_at", null)
    .neq("status", "unregistered")
    .order("position")
    .order("shirt_number", { nullsFirst: false })
    .order("sort_order");
  return data ?? [];
});

export const getPlayerBySlug = cache(async (slug: string) => {
  const { data } = await getPublicClient().from("players").select("*").eq("slug", slug).is("deleted_at", null).maybeSingle();
  return data;
});

/** Season totals for many players (summing all competitions of the season). */
export async function getSeasonTotals(seasonId: string | null) {
  let q = getPublicClient().from("player_statistics").select("*");
  if (seasonId) q = q.eq("season_id", seasonId);
  const { data } = await q;
  const totals = new Map<string, { appearances: number; starts: number; minutes: number; goals: number; assists: number; yellow_cards: number; red_cards: number; ratingSum: number; ratingCount: number }>();
  for (const r of data ?? []) {
    if (!r.player_id) continue;
    const t = totals.get(r.player_id) ?? { appearances: 0, starts: 0, minutes: 0, goals: 0, assists: 0, yellow_cards: 0, red_cards: 0, ratingSum: 0, ratingCount: 0 };
    t.appearances += r.appearances ?? 0;
    t.starts += r.starts ?? 0;
    t.minutes += r.minutes ?? 0;
    t.goals += r.goals ?? 0;
    t.assists += r.assists ?? 0;
    t.yellow_cards += r.yellow_cards ?? 0;
    t.red_cards += r.red_cards ?? 0;
    if (r.avg_rating !== null && r.avg_rating !== undefined) {
      t.ratingSum += Number(r.avg_rating) * (r.appearances ?? 1);
      t.ratingCount += r.appearances ?? 1;
    }
    totals.set(r.player_id, t);
  }
  return new Map(
    [...totals].map(([id, t]) => [id, { ...t, rating: t.ratingCount ? Math.round((t.ratingSum / t.ratingCount) * 100) / 100 : null }]),
  );
}

export type SeasonTotals = Awaited<ReturnType<typeof getSeasonTotals>> extends Map<string, infer V> ? V : never;

export async function getPlayerCompetitionStats(playerId: string) {
  const { data } = await getPublicClient()
    .from("player_statistics")
    .select("*")
    .eq("player_id", playerId);
  const compIds = [...new Set((data ?? []).map((r) => r.competition_id).filter(Boolean))] as string[];
  const { data: comps } = compIds.length
    ? await getPublicClient().from("competitions").select("id, slug, name_ar, name_en, season:seasons(name, start_date)").in("id", compIds)
    : { data: [] };
  const byId = new Map((comps ?? []).map((c) => [c.id, c]));
  return (data ?? [])
    .map((r) => ({ ...r, competition: byId.get(r.competition_id!) ?? null }))
    .sort((a, b) => (b.competition?.season?.start_date ?? "").localeCompare(a.competition?.season?.start_date ?? ""));
}

export async function getPlayerMatchLog(playerId: string, limit = 20) {
  const supabase = getPublicClient();
  const { data: lineups } = await supabase
    .from("match_lineups")
    .select(`is_starter, minutes_played, rating, match:matches!inner(id, slug, kickoff_at, status, home_score, away_score, deleted_at,
      home:teams!matches_home_team_id_fkey(id, name_ar, name_en, short_name, logo_url),
      away:teams!matches_away_team_id_fkey(id, name_ar, name_en, short_name, logo_url),
      competition:competitions!matches_competition_id_fkey(name_ar, name_en))`)
    .eq("player_id", playerId)
    .is("match.deleted_at", null)
    .in("match.status", ["full_time", "live", "half_time"]);
  const matchIds = (lineups ?? []).map((l) => l.match.id);
  const { data: events } = matchIds.length
    ? await supabase
        .from("match_events")
        .select("match_id, type, player_id, related_player_id")
        .in("match_id", matchIds)
        .or(`player_id.eq.${playerId},related_player_id.eq.${playerId}`)
    : { data: [] };
  return (lineups ?? [])
    .map((l) => {
      const ev = (events ?? []).filter((e) => e.match_id === l.match.id);
      return {
        ...l,
        goals: ev.filter((e) => e.player_id === playerId && (e.type === "goal" || e.type === "penalty_goal")).length,
        assists: ev.filter((e) => e.related_player_id === playerId && (e.type === "goal" || e.type === "penalty_goal")).length,
        yellow: ev.filter((e) => e.player_id === playerId && e.type === "yellow_card").length,
        red: ev.filter((e) => e.player_id === playerId && (e.type === "red_card" || e.type === "second_yellow")).length,
      };
    })
    .filter((l) => l.is_starter || (l.minutes_played ?? 0) > 0)
    .sort((a, b) => b.match.kickoff_at.localeCompare(a.match.kickoff_at))
    .slice(0, limit);
}

export const listStaff = cache(async () => {
  const { data } = await getPublicClient().from("staff").select("*").is("deleted_at", null).order("sort_order").order("full_name_ar");
  return data ?? [];
});

export const getStaffBySlug = cache(async (slug: string) => {
  const { data } = await getPublicClient().from("staff").select("*").eq("slug", slug).is("deleted_at", null).maybeSingle();
  return data;
});

export async function getPlayersByIds(ids: string[]) {
  if (!ids.length) return [];
  const { data } = await getPublicClient()
    .from("players")
    .select("id, slug, full_name_ar, full_name_en, short_name_ar, short_name_en, photo_url, shirt_number, position")
    .in("id", ids)
    .is("deleted_at", null);
  return data ?? [];
}
