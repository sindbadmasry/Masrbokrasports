import { getServerClient } from "@/lib/supabase/server";
import { MatchLiveControl, LineupEditor, EventsEditor, StatsEditor, type PlayerOption } from "./match-editors";

/** Match center management below the match form: live control, lineups, events, statistics. */
export async function MatchManager({ matchId }: { matchId: string }) {
  const db = await getServerClient();
  const [{ data: match }, { data: lineups }, { data: events }, { data: stats }, { data: players }] = await Promise.all([
    db
      .from("matches")
      .select("id, status, live_minute, home_score, away_score, home_team_id, away_team_id, home_formation, away_formation, home:teams!matches_home_team_id_fkey(id, name_ar, is_own_club), away:teams!matches_away_team_id_fkey(id, name_ar, is_own_club)")
      .eq("id", matchId)
      .maybeSingle(),
    db.from("match_lineups").select("*").eq("match_id", matchId).order("is_starter", { ascending: false }).order("slot").order("shirt_number"),
    db.from("match_events").select("*").eq("match_id", matchId).order("minute").order("extra_minute", { nullsFirst: true }).order("created_at"),
    db.from("match_statistics").select("*").eq("match_id", matchId),
    db.from("players").select("id, full_name_ar, short_name_ar, shirt_number, position, detailed_position").is("deleted_at", null).order("shirt_number"),
  ]);
  if (!match || !match.home || !match.away) return null;

  const ownPlayers: PlayerOption[] = (players ?? []).map((p) => ({
    id: p.id,
    label: `${p.shirt_number ?? "-"} · ${p.short_name_ar || p.full_name_ar}`,
    number: p.shirt_number,
    position: p.detailed_position || p.position,
  }));
  const teams = [
    { id: match.home.id, name: match.home.name_ar, own: match.home.is_own_club, formation: match.home_formation, side: "home" as const },
    { id: match.away.id, name: match.away.name_ar, own: match.away.is_own_club, formation: match.away_formation, side: "away" as const },
  ];

  return (
    <div className="mt-10 space-y-8">
      <div className="flex items-center gap-3">
        <h2 className="text-2xl font-black">مركز المباراة</h2>
        <span className="h-px flex-1 bg-line" />
      </div>
      <MatchLiveControl
        matchId={match.id}
        status={match.status}
        minute={match.live_minute}
        homeScore={match.home_score}
        awayScore={match.away_score}
        homeName={match.home.name_ar}
        awayName={match.away.name_ar}
      />
      <EventsEditor matchId={match.id} teams={teams} ownPlayers={ownPlayers} events={events ?? []} />
      <div className="grid gap-6 2xl:grid-cols-2">
        {teams.map((t) => (
          <LineupEditor
            key={t.id}
            matchId={match.id}
            team={t}
            ownPlayers={t.own ? ownPlayers : null}
            rows={(lineups ?? []).filter((l) => l.team_id === t.id)}
          />
        ))}
      </div>
      <StatsEditor
        matchId={match.id}
        homeName={match.home.name_ar}
        awayName={match.away.name_ar}
        home={(stats ?? []).find((s) => s.team_id === match.home_team_id) ?? null}
        away={(stats ?? []).find((s) => s.team_id === match.away_team_id) ?? null}
      />
    </div>
  );
}
