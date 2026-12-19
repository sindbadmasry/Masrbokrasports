import { describe, expect, it } from "vitest";
import { computeStandings, type StandingMatch } from "@/lib/domain/standings";

let day = 1;
const m = (home: string, away: string, hs: number | null, as: number | null, status = "full_time"): StandingMatch => ({
  home_team_id: home,
  away_team_id: away,
  home_score: hs,
  away_score: as,
  status,
  kickoff_at: `2026-01-${String(day++).padStart(2, "0")}T18:00:00Z`,
});
const teams = (...ids: string[]) => ids.map((team_id) => ({ team_id }));

describe("computeStandings", () => {
  it("awards points and goal totals from finished matches only", () => {
    const rows = computeStandings(teams("A", "B", "C"), [m("A", "B", 2, 0), m("B", "C", 1, 1), m("C", "A", 0, 3), m("A", "C", null, null, "scheduled")]);
    const a = rows.find((r) => r.team_id === "A")!;
    expect(a).toMatchObject({ position: 1, played: 2, won: 2, drawn: 0, lost: 0, goals_for: 5, goals_against: 0, goal_difference: 5, points: 6 });
    const b = rows.find((r) => r.team_id === "B")!;
    expect(b).toMatchObject({ played: 2, drawn: 1, lost: 1, points: 1 });
    expect(rows.map((r) => r.position)).toEqual([1, 2, 3]);
  });

  it("ignores live, postponed and cancelled matches", () => {
    const rows = computeStandings(teams("A", "B"), [m("A", "B", 1, 0, "live"), m("A", "B", 1, 0, "postponed"), m("A", "B", 1, 0, "cancelled")]);
    expect(rows.every((r) => r.played === 0 && r.points === 0)).toBe(true);
  });

  it("applies custom points rules and point adjustments", () => {
    const rows = computeStandings(
      [{ team_id: "A", points_adjustment: -3 }, { team_id: "B" }],
      [m("A", "B", 1, 0), m("B", "A", 0, 0)],
      { rules: { win: 2, draw: 1, loss: 0 } },
    );
    const a = rows.find((r) => r.team_id === "A")!;
    expect(a.points).toBe(2 + 1 - 3);
    expect(a.points_adjustment).toBe(-3);
    expect(rows[0].team_id).toBe("B"); // B: 1 point > A: 0
  });

  it("breaks ties by goal difference then goals scored", () => {
    // A and B both 3 pts; A has better GD
    const rows = computeStandings(teams("A", "B", "C", "D"), [m("A", "C", 3, 0), m("B", "D", 1, 0), m("C", "D", 0, 0)], {
      tiebreakers: ["goal_difference", "goals_for"],
    });
    expect(rows[0].team_id).toBe("A");
    expect(rows[1].team_id).toBe("B");
  });

  it("uses the head-to-head mini league when chosen first", () => {
    // A and B equal on points; B has better GD overall but lost to A.
    const rows = computeStandings(teams("A", "B", "C"), [m("A", "B", 1, 0), m("B", "C", 5, 0), m("C", "A", 1, 0)], {
      tiebreakers: ["head_to_head", "goal_difference"],
    });
    const order = rows.map((r) => r.team_id);
    // All three have 3 points; h2h among all three: each won one -> falls to GD: B(+4) A(0) C(-4)
    expect(order).toEqual(["B", "A", "C"]);

    const two = computeStandings(teams("A", "B", "C"), [m("A", "B", 1, 0), m("B", "C", 5, 0), m("C", "A", 0, 0), m("A", "C", 0, 1)], {
      tiebreakers: ["head_to_head", "goal_difference"],
    });
    // A: W, D, L = 4 pts; B: L, W = 3; C: W, D, L = 4 -> A vs C h2h: draw + C win -> C first
    expect(two[0].team_id).toBe("C");
    expect(two[1].team_id).toBe("A");
  });

  it("uses fair play (fewer disciplinary points) when configured", () => {
    const rows = computeStandings(teams("A", "B"), [m("A", "B", 1, 1)], { tiebreakers: ["fair_play"], fairPlay: { A: 5, B: 2 } });
    expect(rows[0].team_id).toBe("B");
  });

  it("ranks teams within their own groups", () => {
    const rows = computeStandings(
      [
        { team_id: "A", group_name: "1" },
        { team_id: "B", group_name: "1" },
        { team_id: "C", group_name: "2" },
        { team_id: "D", group_name: "2" },
      ],
      [m("A", "B", 0, 2), m("C", "D", 3, 0)],
    );
    const pos = Object.fromEntries(rows.map((r) => [r.team_id, r.position]));
    expect(pos).toEqual({ B: 1, A: 2, C: 1, D: 2 });
  });

  it("builds recent form newest-first, limited to formLength, regardless of input order", () => {
    const ms = [m("A", "B", 1, 0), m("A", "B", 0, 0), m("A", "B", 0, 1), m("A", "B", 2, 0)]; // W D L W
    const a = computeStandings(teams("A", "B"), [...ms].reverse(), { formLength: 3 }).find((r) => r.team_id === "A")!;
    expect(a.form).toEqual(["W", "L", "D"]);
  });

  it("is deterministic for fully tied teams", () => {
    const run = () => computeStandings(teams("B", "A"), [], { teamNames: { A: "Alpha", B: "Beta" } }).map((r) => r.team_id);
    expect(run()).toEqual(run());
  });
});
