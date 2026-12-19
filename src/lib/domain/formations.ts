/**
 * Formation layouts. Slot 0 is always the goalkeeper.
 * x: 0 (left touchline) → 100 (right touchline), from the team's own perspective
 * y: 0 (own goal line) → 100 (halfway line)
 */
export const FORMATIONS = ["4-4-2", "4-3-3", "4-2-3-1", "3-5-2", "5-3-2"] as const;
export type Formation = (typeof FORMATIONS)[number];

export interface Slot {
  slot: number;
  code: string;
  x: number;
  y: number;
}

const GK: Slot = { slot: 0, code: "GK", x: 50, y: 6 };

const layouts: Record<Formation, Omit<Slot, "slot">[]> = {
  "4-4-2": [
    { code: "RB", x: 85, y: 26 },
    { code: "CB", x: 62, y: 22 },
    { code: "CB", x: 38, y: 22 },
    { code: "LB", x: 15, y: 26 },
    { code: "RM", x: 85, y: 55 },
    { code: "CM", x: 62, y: 52 },
    { code: "CM", x: 38, y: 52 },
    { code: "LM", x: 15, y: 55 },
    { code: "ST", x: 62, y: 84 },
    { code: "ST", x: 38, y: 84 },
  ],
  "4-3-3": [
    { code: "RB", x: 85, y: 26 },
    { code: "CB", x: 62, y: 22 },
    { code: "CB", x: 38, y: 22 },
    { code: "LB", x: 15, y: 26 },
    { code: "CM", x: 72, y: 52 },
    { code: "CM", x: 50, y: 47 },
    { code: "CM", x: 28, y: 52 },
    { code: "RW", x: 82, y: 80 },
    { code: "ST", x: 50, y: 87 },
    { code: "LW", x: 18, y: 80 },
  ],
  "4-2-3-1": [
    { code: "RB", x: 85, y: 26 },
    { code: "CB", x: 62, y: 22 },
    { code: "CB", x: 38, y: 22 },
    { code: "LB", x: 15, y: 26 },
    { code: "DM", x: 62, y: 45 },
    { code: "DM", x: 38, y: 45 },
    { code: "RAM", x: 80, y: 68 },
    { code: "CAM", x: 50, y: 66 },
    { code: "LAM", x: 20, y: 68 },
    { code: "ST", x: 50, y: 88 },
  ],
  "3-5-2": [
    { code: "CB", x: 72, y: 22 },
    { code: "CB", x: 50, y: 20 },
    { code: "CB", x: 28, y: 22 },
    { code: "RWB", x: 88, y: 54 },
    { code: "CM", x: 66, y: 50 },
    { code: "CM", x: 50, y: 45 },
    { code: "CM", x: 34, y: 50 },
    { code: "LWB", x: 12, y: 54 },
    { code: "ST", x: 62, y: 85 },
    { code: "ST", x: 38, y: 85 },
  ],
  "5-3-2": [
    { code: "RWB", x: 88, y: 32 },
    { code: "CB", x: 70, y: 22 },
    { code: "CB", x: 50, y: 20 },
    { code: "CB", x: 30, y: 22 },
    { code: "LWB", x: 12, y: 32 },
    { code: "CM", x: 70, y: 55 },
    { code: "CM", x: 50, y: 52 },
    { code: "CM", x: 30, y: 55 },
    { code: "ST", x: 62, y: 85 },
    { code: "ST", x: 38, y: 85 },
  ],
};

export function isFormation(value: string | null | undefined): value is Formation {
  return !!value && (FORMATIONS as readonly string[]).includes(value);
}

export function formationSlots(formation: Formation): Slot[] {
  return [GK, ...layouts[formation].map((s, i) => ({ ...s, slot: i + 1 }))];
}
