import "server-only";
import { cache } from "react";
import { getPublicClient } from "@/lib/supabase/public";
import type { Tables } from "@/types/database";

export const TEAM_FIELDS = "id, name_ar, name_en, short_name, logo_url, is_own_club" as const;
export const MATCH_LIST_SELECT = `
  id, slug, round, kickoff_at, venue, status, live_minute, home_score, away_score, home_penalties, away_penalties,
  competition_id, home_team_id, away_team_id, highlights_url,
  competition:competitions!matches_competition_id_fkey(id, slug, name_ar, name_en, type, logo_url, season_id),
  home:teams!matches_home_team_id_fkey(${TEAM_FIELDS}),
  away:teams!matches_away_team_id_fkey(${TEAM_FIELDS})
` as const;

export type TeamLite = Pick<Tables<"teams">, "id" | "name_ar" | "name_en" | "short_name" | "logo_url" | "is_own_club">;
export type MatchListItem = Pick<
  Tables<"matches">,
  | "id" | "slug" | "round" | "kickoff_at" | "venue" | "status" | "live_minute" | "home_score" | "away_score"
  | "home_penalties" | "away_penalties" | "competition_id" | "home_team_id" | "away_team_id" | "highlights_url"
> & {
  competition: Pick<Tables<"competitions">, "id" | "slug" | "name_ar" | "name_en" | "type" | "logo_url" | "season_id"> | null;
  home: TeamLite | null;
  away: TeamLite | null;
};

const LIVE_STATUSES = ["live", "half_time"] as const;

export const getOwnTeam = cache(async (): Promise<TeamLite | null> => {
  const { data } = await getPublicClient().from("teams").select(TEAM_FIELDS).eq("is_own_club", true).is("deleted_at", null).maybeSingle();
  return data;
});

function ownFilter(ownId: string) {
  return `home_team_id.eq.${ownId},away_team_id.eq.${ownId}`;
}

export async function getNextMatch(): Promise<MatchListItem | null> {
  const own = await getOwnTeam();
  if (!own) return null;
  const { data } = await getPublicClient()
    .from("matches")
    .select(MATCH_LIST_SELECT)
    .is("deleted_at", null)
    .or(ownFilter(own.id))
    .in("status", ["scheduled", "live", "half_time"])
    .gte("kickoff_at", new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString())
    .order("kickoff_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  return data as MatchListItem | null;
}

export async function getLastResults(limit = 5): Promise<MatchListItem[]> {
  const own = await getOwnTeam();
  if (!own) return [];
  const { data } = await getPublicClient()
    .from("matches")
    .select(MATCH_LIST_SELECT)
    .is("deleted_at", null)
    .or(ownFilter(own.id))
    .eq("status", "full_time")
    .order("kickoff_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as MatchListItem[];
}

/** Ticker: live matches first, then latest results and next fixtures of the club. */
export async function getTickerMatches(): Promise<MatchListItem[]> {
  const own = await getOwnTeam();
  if (!own) return [];
  const supabase = getPublicClient();
  const [live, results, upcoming] = await Promise.all([
    supabase.from("matches").select(MATCH_LIST_SELECT).is("deleted_at", null).in("status", [...LIVE_STATUSES]).order("kickoff_at").limit(6),
    supabase.from("matches").select(MATCH_LIST_SELECT).is("deleted_at", null).or(ownFilter(own.id)).eq("status", "full_time").order("kickoff_at", { ascending: false }).limit(4),
    supabase.from("matches").select(MATCH_LIST_SELECT).is("deleted_at", null).or(ownFilter(own.id)).in("status", ["scheduled", "postponed"]).gte("kickoff_at", new Date().toISOString()).order("kickoff_at").limit(4),
  ]);
  const seen = new Set<string>();
  const out: MatchListItem[] = [];
  for (const m of [...(live.data ?? []), ...(results.data ?? []).reverse(), ...(upcoming.data ?? [])] as MatchListItem[]) {
    if (!seen.has(m.id)) {
      seen.add(m.id);
      out.push(m);
    }
  }
  return out;
}

export interface MatchFilters {
  view?: "upcoming" | "results" | "all";
  competitionId?: string;
  seasonId?: string;
  ownOnly?: boolean;
  limit?: number;
}

export async function listMatches(filters: MatchFilters = {}): Promise<MatchListItem[]> {
  const supabase = getPublicClient();
  let q = supabase.from("matches").select(MATCH_LIST_SELECT).is("deleted_at", null);
  if (filters.ownOnly !== false) {
    const own = await getOwnTeam();
    if (own) q = q.or(ownFilter(own.id));
  }
  if (filters.competitionId) q = q.eq("competition_id", filters.competitionId);
  if (filters.seasonId) {
    const { data: comps } = await supabase.from("competitions").select("id").eq("season_id", filters.seasonId).is("deleted_at", null);
    q = q.in("competition_id", (comps ?? []).map((c) => c.id));
  }
  if (filters.view === "upcoming") q = q.in("status", ["scheduled", "live", "half_time", "postponed"]).order("kickoff_at", { ascending: true });
  else if (filters.view === "results") q = q.in("status", ["full_time", "cancelled"]).order("kickoff_at", { ascending: false });
  else q = q.order("kickoff_at", { ascending: true });
  q = q.limit(filters.limit ?? 200);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []) as MatchListItem[];
}

export const getMatchBySlug = cache(async (slug: string) => {
  const supabase = getPublicClient();
  const { data: match } = await supabase
    .from("matches")
    .select(`*, competition:competitions!matches_competition_id_fkey(id, slug, name_ar, name_en, type, logo_url, season_id, season:seasons(name)),
      home:teams!matches_home_team_id_fkey(${TEAM_FIELDS}), away:teams!matches_away_team_id_fkey(${TEAM_FIELDS})`)
    .eq("slug", slug)
    .is("deleted_at", null)
    .maybeSingle();
  if (!match) return null;

  const [lineups, events, stats, news, media, polls] = await Promise.all([
    supabase
      .from("match_lineups")
      .select("*, player:players(id, slug, short_name_ar, short_name_en, full_name_ar, full_name_en, photo_url, shirt_number)")
      .eq("match_id", match.id)
      .order("is_starter", { ascending: false })
      .order("slot", { ascending: true, nullsFirst: false }),
    supabase
      .from("match_events")
      .select("*, player:players!match_events_player_id_fkey(id, slug, short_name_ar, short_name_en), related:players!match_events_related_player_id_fkey(id, slug, short_name_ar, short_name_en)")
      .eq("match_id", match.id)
      .order("minute")
      .order("extra_minute", { nullsFirst: true })
      .order("created_at"),
    supabase.from("match_statistics").select("*").eq("match_id", match.id),
    supabase
      .from("news")
      .select("id, slug, title_ar, title_en, cover_url, published_at")
      .eq("match_id", match.id)
      .order("published_at", { ascending: false })
      .limit(4),
    supabase.from("media").select("*").eq("match_id", match.id).is("deleted_at", null).order("created_at", { ascending: false }).limit(12),
    supabase.from("polls").select("id").eq("match_id", match.id).is("deleted_at", null).limit(1),
  ]);

  return {
    match,
    lineups: lineups.data ?? [],
    events: events.data ?? [],
    stats: stats.data ?? [],
    news: news.data ?? [],
    media: media.data ?? [],
    pollId: polls.data?.[0]?.id ?? null,
  };
});

export type MatchDetail = NonNullable<Awaited<ReturnType<typeof getMatchBySlug>>>;

/** All club matches (for team statistics). */
export async function getOwnMatchesForStats() {
  const own = await getOwnTeam();
  if (!own) return { own: null, matches: [] };
  const { data } = await getPublicClient()
    .from("matches")
    .select("id, home_team_id, away_team_id, home_score, away_score, status, kickoff_at, competition_id, competition:competitions!matches_competition_id_fkey(id, name_ar, name_en, season_id, season:seasons(id, name))")
    .is("deleted_at", null)
    .or(ownFilter(own.id))
    .order("kickoff_at");
  return { own, matches: data ?? [] };
}
