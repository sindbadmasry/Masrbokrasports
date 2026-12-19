import { describe, expect, it } from "vitest";
import { computeTeamRecord, outcomeFor, type TeamMatch } from "@/lib/domain/team-stats";

let n = 0;
const g = (home: string, away: string, hs: number | null, as: number | null, status = "full_time"): TeamMatch => ({
  id: String(++n),
  home_team_id: home,
  away_team_id: away,
  home_score: hs,
  away_score: as,
  status,
  kickoff_at: `2026-02-${String(n).padStart(2, "0")}T18:00:00Z`,
});

describe("team stats", () => {
  it("returns the outcome from the team's perspective", () => {
    expect(outcomeFor("US", g("US", "X", 2, 1))).toBe("W");
    expect(outcomeFor("US", g("X", "US", 2, 1))).toBe("L");
    expect(outcomeFor("US", g("X", "US", 1, 1))).toBe("D");
    expect(outcomeFor("US", g("X", "Y", 1, 0))).toBeNull();
    expect(outcomeFor("US", g("US", "X", null, null, "scheduled"))).toBeNull();
  });

  it("aggregates a season record", () => {
    const ms = [g("US", "A", 2, 0), g("B", "US", 1, 3), g("US", "C", 0, 0), g("D", "US", 2, 1), g("US", "E", 1, 0), g("US", "F", null, null, "scheduled")];
    const r = computeTeamRecord("US", ms);
    expect(r).toMatchObject({ played: 5, wins: 3, draws: 1, losses: 1, goalsFor: 7, goalsAgainst: 3, points: 10, cleanSheets: 3, bestWinStreak: 2 });
    expect(r.winRate).toBeCloseTo(0.6);
    expect(r.avgGoalsFor).toBeCloseTo(1.4);
    // newest first: chronological W W D L W
    expect(r.form).toEqual(["W", "L", "D", "W", "W"]);
    expect(r.currentStreak).toEqual({ type: "W", length: 1 });
  });

  it("handles a team with no finished matches", () => {
    const r = computeTeamRecord("US", [g("US", "A", null, null, "scheduled")]);
    expect(r.played).toBe(0);
    expect(r.winRate).toBe(0);
    expect(r.currentStreak).toBeNull();
  });
});
