import { describe, expect, it } from "vitest";
import { initials, slugify } from "@/lib/utils";
import { ageFrom, readingMinutes, stripHtml } from "@/lib/format";
import { looksLikeSpam } from "@/lib/security";

describe("slugify", () => {
  it("creates URL-safe slugs", () => {
    expect(slugify("Hello World!  2026")).toBe("hello-world-2026");
    expect(slugify("  --Already-slug--  ")).toBe("already-slug");
  });
  it("transliterates Arabic", () => {
    const s = slugify("فوز كبير للفريق");
    expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(s.length).toBeGreaterThan(3);
  });
  it("never returns an empty slug and respects max length", () => {
    expect(slugify("!!!")).toBe("item");
    expect(slugify("a".repeat(200), 50)).toHaveLength(50);
  });
});

describe("format helpers", () => {
  it("strips HTML and truncates", () => {
    expect(stripHtml("<p>Hello <b>world</b></p>")).toBe("Hello world");
    expect(stripHtml("<p>" + "x".repeat(300) + "</p>", 10).length).toBeLessThanOrEqual(11);
  });
  it("estimates reading time (min 1)", () => {
    expect(readingMinutes("<p>short</p>")).toBe(1);
    expect(readingMinutes("<p>" + "word ".repeat(1000) + "</p>")).toBeGreaterThan(3);
  });
  it("computes age", () => {
    expect(ageFrom("2000-06-15", new Date("2026-06-14"))).toBe(25);
    expect(ageFrom("2000-06-15", new Date("2026-06-15"))).toBe(26);
    expect(ageFrom(null)).toBeNull();
  });
  it("builds initials", () => {
    expect(initials("Masr Bokra Sports")).toBe("MB");
  });
});

describe("spam heuristic", () => {
  it("flags link farms and repeated characters", () => {
    expect(looksLikeSpam("visit http://a.com http://b.com http://c.com")).toBe(true);
    expect(looksLikeSpam("!!!!!!!!!!!!!!!!!!!!!")).toBe(true);
    expect(looksLikeSpam("Great match, well played!")).toBe(false);
  });
});
