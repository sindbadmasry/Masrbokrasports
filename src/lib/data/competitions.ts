import "server-only";
import { cache } from "react";
import { getPublicClient } from "@/lib/supabase/public";
import { computeStandings, type StandingRow, type Tiebreaker } from "@/lib/domain/standings";
import { TEAM_FIELDS, type TeamLite } from "./matches";

export const getSeasons = cache(async () => {
  const { data } = await getPublicClient().from("seasons").select("*").order("start_date", { ascending: false });
  return data ?? [];
});

export const getCurrentSeason = cache(async () => {
  const seasons = await getSeasons();
  return seasons.find((s) => s.is_current) ?? seasons[0] ?? null;
});

export const listCompetitions = cache(async (seasonId?: string) => {
  let q = getPublicClient()
    .from("competitions")
    .select("*, season:seasons(id, name, is_current)")
    .is("deleted_at", null)
    .order("type")
    .order("name_ar");
  if (seasonId) q = q.eq("season_id", seasonId);
  const { data } = await q;
  return data ?? [];
});

export const getCompetitionBySlug = cache(async (slug: string) => {
  const { data } = await getPublicClient()
    .from("competitions")
    .select("*, season:seasons(id, name, is_current)")
    .eq("slug", slug)
    .is("deleted_at", null)
    .maybeSingle();
  return data;
});

export type StandingWithTeam = StandingRow & { team: TeamLite };

/** Standings computed from full-time results with the competition's own rules. */
export const getStandings = cache(async (competitionId: string): Promise<StandingWithTeam[]> => {
  const supabase = getPublicClient();
  const [{ data: comp }, { data: entries }, { data: matches }, { data: cards }] = await Promise.all([
    supabase.from("competitions").select("points_win, points_draw, points_loss, tiebreakers").eq("id", competitionId).maybeSingle(),
    supabase.from("standings").select(`team_id, group_name, points_adjustment, team:teams(${TEAM_FIELDS})`).eq("competition_id", competitionId),
    supabase
      .from("matches")
      .select("home_team_id, away_team_id, home_score, away_score, status, kickoff_at")
      .eq("competition_id", competitionId)
      .is("deleted_at", null),
    supabase
      .from("match_events")
      .select("team_id, type, match:matches!inner(competition_id, deleted_at)")
      .eq("match.competition_id", competitionId)
      .in("type", ["yellow_card", "second_yellow", "red_card"]),
  ]);
  if (!comp || !entries) return [];

  const fairPlay: Record<string, number> = {};
  for (const c of cards ?? []) {
    if (!c.team_id) continue;
    fairPlay[c.team_id] = (fairPlay[c.team_id] ?? 0) + (c.type === "yellow_card" ? 1 : 3);
  }
  const teams = new Map(entries.filter((e) => e.team).map((e) => [e.team_id, e.team as TeamLite]));
  const rows = computeStandings(entries, matches ?? [], {
    rules: { win: comp.points_win, draw: comp.points_draw, loss: comp.points_loss },
    tiebreakers: comp.tiebreakers as Tiebreaker[],
    fairPlay,
    teamNames: Object.fromEntries([...teams].map(([id, t]) => [id, t.name_en])),
  });
  return rows.filter((r) => teams.has(r.team_id)).map((r) => ({ ...r, team: teams.get(r.team_id)! }));
});

/** The league to feature on the home page: settings choice, else the current season's league containing the club. */
export async function getFeaturedLeague(preferredId: string | null) {
  const supabase = getPublicClient();
  if (preferredId) {
    const { data } = await supabase.from("competitions").select("*").eq("id", preferredId).is("deleted_at", null).maybeSingle();
    if (data) return data;
  }
  const season = await getCurrentSeason();
  if (!season) return null;
  const { data } = await supabase
    .from("competitions")
    .select("*")
    .eq("season_id", season.id)
    .eq("type", "league")
    .eq("show_standings", true)
    .is("deleted_at", null)
    .limit(1)
    .maybeSingle();
  return data;
}

export const getTopScorers = cache(async (competitionId: string, limit = 10) => {
  const { data } = await getPublicClient()
    .from("player_statistics")
    .select("player_id, goals, assists, appearances, minutes")
    .eq("competition_id", competitionId)
    .gt("goals", 0)
    .order("goals", { ascending: false })
    .order("assists", { ascending: false })
    .limit(limit);
  return data ?? [];
});
