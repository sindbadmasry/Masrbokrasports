/** Aggregated record of one team over a list of matches (pure). */

export interface TeamMatch {
  id: string;
  home_team_id: string;
  away_team_id: string;
  home_score: number | null;
  away_score: number | null;
  status: string;
  kickoff_at: string;
  competition_id?: string;
}

export type Outcome = "W" | "D" | "L";

export interface TeamRecord {
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  winRate: number;
  avgGoalsFor: number;
  avgGoalsAgainst: number;
  bestWinStreak: number;
  currentStreak: { type: Outcome; length: number } | null;
  cleanSheets: number;
  form: Outcome[];
}

export function outcomeFor(teamId: string, m: TeamMatch): Outcome | null {
  if (m.status !== "full_time" || m.home_score === null || m.away_score === null) return null;
  const isHome = m.home_team_id === teamId;
  if (!isHome && m.away_team_id !== teamId) return null;
  const gf = isHome ? m.home_score : m.away_score;
  const ga = isHome ? m.away_score : m.home_score;
  return gf > ga ? "W" : gf < ga ? "L" : "D";
}

export function computeTeamRecord(teamId: string, matches: TeamMatch[], formLength = 5): TeamRecord {
  const played = matches
    .filter((m) => outcomeFor(teamId, m) !== null)
    .sort((a, b) => a.kickoff_at.localeCompare(b.kickoff_at));

  const rec: TeamRecord = {
    played: played.length,
    wins: 0,
    draws: 0,
    losses: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    points: 0,
    winRate: 0,
    avgGoalsFor: 0,
    avgGoalsAgainst: 0,
    bestWinStreak: 0,
    currentStreak: null,
    cleanSheets: 0,
    form: [],
  };

  let streak = 0;
  const outcomes: Outcome[] = [];
  for (const m of played) {
    const isHome = m.home_team_id === teamId;
    const gf = (isHome ? m.home_score : m.away_score)!;
    const ga = (isHome ? m.away_score : m.home_score)!;
    rec.goalsFor += gf;
    rec.goalsAgainst += ga;
    if (ga === 0) rec.cleanSheets++;
    const o = outcomeFor(teamId, m)!;
    outcomes.push(o);
    if (o === "W") {
      rec.wins++;
      rec.points += 3;
      streak++;
      rec.bestWinStreak = Math.max(rec.bestWinStreak, streak);
    } else {
      streak = 0;
      if (o === "D") {
        rec.draws++;
        rec.points += 1;
      } else rec.losses++;
    }
  }

  if (rec.played > 0) {
    rec.winRate = rec.wins / rec.played;
    rec.avgGoalsFor = rec.goalsFor / rec.played;
    rec.avgGoalsAgainst = rec.goalsAgainst / rec.played;
    const last = outcomes[outcomes.length - 1];
    let len = 0;
    for (let i = outcomes.length - 1; i >= 0 && outcomes[i] === last; i--) len++;
    rec.currentStreak = { type: last, length: len };
  }
  rec.form = outcomes.slice(-formLength).reverse();
  return rec;
}

/** Group a team's matches by a key (competition, season…) and compute a record for each. */
export function recordsBy<K extends string>(
  teamId: string,
  matches: TeamMatch[],
  keyOf: (m: TeamMatch) => K | null | undefined,
): Map<K, TeamRecord> {
  const groups = new Map<K, TeamMatch[]>();
  for (const m of matches) {
    const k = keyOf(m);
    if (!k) continue;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(m);
  }
  const out = new Map<K, TeamRecord>();
  groups.forEach((list, k) => out.set(k, computeTeamRecord(teamId, list)));
  return out;
}
