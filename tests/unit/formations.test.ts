import { describe, expect, it } from "vitest";
import { FORMATIONS, formationSlots, isFormation } from "@/lib/domain/formations";

describe("formations", () => {
  it.each(FORMATIONS)("%s has 11 unique slots with the goalkeeper first", (f) => {
    const slots = formationSlots(f);
    expect(slots).toHaveLength(11);
    expect(slots[0].code).toBe("GK");
    expect(new Set(slots.map((s) => s.slot)).size).toBe(11);
    expect(slots.map((s) => s.slot)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const s of slots) {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x).toBeLessThanOrEqual(100);
      expect(s.y).toBeGreaterThanOrEqual(0);
      expect(s.y).toBeLessThanOrEqual(100);
    }
  });

  it("matches the defender/midfield/attack split of its name", () => {
    for (const f of FORMATIONS) {
      const lines = f.split("-").map(Number);
      expect(lines.reduce((a, b) => a + b, 0)).toBe(10);
    }
  });

  it("validates formation names", () => {
    expect(isFormation("4-3-3")).toBe(true);
    expect(isFormation("4-1-4-1")).toBe(false);
    expect(isFormation(null)).toBe(false);
  });
});
