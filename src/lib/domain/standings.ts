/**
 * League table calculation. Pure & deterministic so it can be unit-tested and
 * used anywhere (server pages, admin preview). Figures are always derived from
 * results — nothing is stored twice.
 */

export type Tiebreaker =
  | "goal_difference"
  | "goals_for"
  | "goals_against"
  | "head_to_head"
  | "wins"
  | "away_goals"
  | "fair_play";

export const ALL_TIEBREAKERS: Tiebreaker[] = [
  "goal_difference",
  "goals_for",
  "goals_against",
  "head_to_head",
  "wins",
  "away_goals",
  "fair_play",
];

export interface StandingMatch {
  home_team_id: string;
  away_team_id: string;
  home_score: number | null;
  away_score: number | null;
  status: string;
  kickoff_at: string;
}

export interface StandingEntry {
  team_id: string;
  points_adjustment?: number | null;
  group_name?: string | null;
}

export interface PointsRules {
  win: number;
  draw: number;
  loss: number;
}

export interface StandingRow {
  team_id: string;
  group_name: string | null;
  position: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goals_for: number;
  goals_against: number;
  goal_difference: number;
  away_goals: number;
  points: number;
  points_adjustment: number;
  form: ("W" | "D" | "L")[];
}

export interface ComputeOptions {
  rules?: PointsRules;
  tiebreakers?: Tiebreaker[];
  /** Disciplinary points per team (lower is better), used by `fair_play`. */
  fairPlay?: Record<string, number>;
  /** Used as last resort for a stable order. */
  teamNames?: Record<string, string>;
  formLength?: number;
}

const DEFAULT_RULES: PointsRules = { win: 3, draw: 1, loss: 0 };

function isCounted(m: StandingMatch) {
  return m.status === "full_time" && m.home_score !== null && m.away_score !== null;
}

export function computeStandings(
  entries: StandingEntry[],
  matches: StandingMatch[],
  options: ComputeOptions = {},
): StandingRow[] {
  const rules = options.rules ?? DEFAULT_RULES;
  const tiebreakers = options.tiebreakers ?? ["goal_difference", "goals_for", "head_to_head", "wins"];
  const formLength = options.formLength ?? 5;

  const rows = new Map<string, StandingRow>();
  for (const e of entries) {
    rows.set(e.team_id, {
      team_id: e.team_id,
      group_name: e.group_name ?? null,
      position: 0,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goals_for: 0,
      goals_against: 0,
      goal_difference: 0,
      away_goals: 0,
      points: e.points_adjustment ?? 0,
      points_adjustment: e.points_adjustment ?? 0,
      form: [],
    });
  }

  const counted = matches
    .filter((m) => isCounted(m) && rows.has(m.home_team_id) && rows.has(m.away_team_id))
    .sort((a, b) => a.kickoff_at.localeCompare(b.kickoff_at));

  for (const m of counted) {
    const home = rows.get(m.home_team_id)!;
    const away = rows.get(m.away_team_id)!;
    const hs = m.home_score!;
    const as = m.away_score!;
    home.played++;
    away.played++;
    home.goals_for += hs;
    home.goals_against += as;
    away.goals_for += as;
    away.goals_against += hs;
    away.away_goals += as;
    if (hs > as) {
      home.won++;
      away.lost++;
      home.points += rules.win;
      away.points += rules.loss;
      home.form.unshift("W");
      away.form.unshift("L");
    } else if (hs < as) {
      away.won++;
      home.lost++;
      away.points += rules.win;
      home.points += rules.loss;
      home.form.unshift("L");
      away.form.unshift("W");
    } else {
      home.drawn++;
      away.drawn++;
      home.points += rules.draw;
      away.points += rules.draw;
      home.form.unshift("D");
      away.form.unshift("D");
    }
  }

  for (const r of rows.values()) {
    r.goal_difference = r.goals_for - r.goals_against;
    r.form = r.form.slice(0, formLength);
  }

  // Rank separately per group (null group = single table)
  const groups = new Map<string, StandingRow[]>();
  for (const r of rows.values()) {
    const key = r.group_name ?? "";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(r);
  }

  const result: StandingRow[] = [];
  for (const key of [...groups.keys()].sort()) {
    const ordered = rank(groups.get(key)!, ["points", ...tiebreakers], counted, rules, options);
    ordered.forEach((r, i) => (r.position = i + 1));
    result.push(...ordered);
  }
  return result;
}

type Criterion = "points" | Tiebreaker;

function rank(
  group: StandingRow[],
  criteria: Criterion[],
  matches: StandingMatch[],
  rules: PointsRules,
  options: ComputeOptions,
): StandingRow[] {
  if (group.length <= 1) return group;
  if (criteria.length === 0) {
    const names = options.teamNames ?? {};
    return [...group].sort((a, b) =>
      (names[a.team_id] ?? a.team_id).localeCompare(names[b.team_id] ?? b.team_id),
    );
  }
  const [criterion, ...rest] = criteria;
  const values = criterionValues(criterion, group, matches, rules, options);
  const sorted = [...group].sort((a, b) => compareVectors(values.get(b.team_id)!, values.get(a.team_id)!));

  // Split into runs of equal values and break remaining ties with the next criteria.
  const out: StandingRow[] = [];
  let i = 0;
  while (i < sorted.length) {
    let j = i + 1;
    while (j < sorted.length && compareVectors(values.get(sorted[i].team_id)!, values.get(sorted[j].team_id)!) === 0) j++;
    const tied = sorted.slice(i, j);
    out.push(...(tied.length > 1 ? rank(tied, rest, matches, rules, options) : tied));
    i = j;
  }
  return out;
}

/** Higher vector = better. */
function criterionValues(
  criterion: Criterion,
  group: StandingRow[],
  matches: StandingMatch[],
  rules: PointsRules,
  options: ComputeOptions,
): Map<string, number[]> {
  const v = new Map<string, number[]>();
  switch (criterion) {
    case "points":
      group.forEach((r) => v.set(r.team_id, [r.points]));
      break;
    case "goal_difference":
      group.forEach((r) => v.set(r.team_id, [r.goal_difference]));
      break;
    case "goals_for":
      group.forEach((r) => v.set(r.team_id, [r.goals_for]));
      break;
    case "goals_against":
      group.forEach((r) => v.set(r.team_id, [-r.goals_against]));
      break;
    case "wins":
      group.forEach((r) => v.set(r.team_id, [r.won]));
      break;
    case "away_goals":
      group.forEach((r) => v.set(r.team_id, [r.away_goals]));
      break;
    case "fair_play":
      group.forEach((r) => v.set(r.team_id, [-(options.fairPlay?.[r.team_id] ?? 0)]));
      break;
    case "head_to_head": {
      // Mini-league between the tied teams only: points, goal difference, goals scored.
      const ids = new Set(group.map((r) => r.team_id));
      const mini = new Map<string, { pts: number; gf: number; ga: number }>();
      ids.forEach((id) => mini.set(id, { pts: 0, gf: 0, ga: 0 }));
      for (const m of matches) {
        if (!ids.has(m.home_team_id) || !ids.has(m.away_team_id)) continue;
        const h = mini.get(m.home_team_id)!;
        const a = mini.get(m.away_team_id)!;
        const hs = m.home_score!;
        const as = m.away_score!;
        h.gf += hs;
        h.ga += as;
        a.gf += as;
        a.ga += hs;
        if (hs > as) {
          h.pts += rules.win;
          a.pts += rules.loss;
        } else if (hs < as) {
          a.pts += rules.win;
          h.pts += rules.loss;
        } else {
          h.pts += rules.draw;
          a.pts += rules.draw;
        }
      }
      mini.forEach((s, id) => v.set(id, [s.pts, s.gf - s.ga, s.gf]));
      break;
    }
  }
  return v;
}

function compareVectors(a: number[], b: number[]) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}
