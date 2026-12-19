import { describe, expect, it } from "vitest";
import { academyApplicationSchema, commentSchema, contactSchema, subscribeSchema } from "@/lib/validation/public";
import { HOME_SECTION_KEYS, NAV_KEYS, parseSettings } from "@/lib/settings/schema";
import { buildResourceSchema, initialValues } from "@/lib/admin/schema";
import { getResource, RESOURCES } from "@/lib/admin/resources";
import { sniffType } from "@/lib/admin/file-type";

describe("public form schemas", () => {
  it("validates contact messages and rejects the honeypot", () => {
    const ok = { name: "Ali", email: "A@Example.com", subject: "Tickets", message: "When do tickets go on sale?", website: "" };
    const parsed = contactSchema.parse(ok);
    expect(parsed.email).toBe("a@example.com");
    expect(contactSchema.safeParse({ ...ok, website: "http://spam" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...ok, message: "short" }).success).toBe(false);
  });
  it("validates newsletter, comments and academy applications", () => {
    expect(subscribeSchema.safeParse({ email: "fan@example.com", locale: "ar" }).success).toBe(true);
    expect(subscribeSchema.safeParse({ email: "nope", locale: "ar" }).success).toBe(false);
    expect(commentSchema.safeParse({ news_id: "not-uuid", author_name: "A", body: "x" }).success).toBe(false);
    const year = new Date().getFullYear();
    const app = { player_name: "Omar Ali", birth_date: `${year - 12}-03-01`, guardian_name: "Ali Omar", phone: "+20 100 123 4567" };
    expect(academyApplicationSchema.safeParse(app).success).toBe(true);
    expect(academyApplicationSchema.safeParse({ ...app, birth_date: `${year - 1}-03-01` }).success).toBe(false);
  });
});

describe("site settings", () => {
  it("falls back to defaults for missing or invalid values", () => {
    const s = parseSettings([{ key: "theme", value: { primary: "red", accent: "#000000" } }]);
    expect(s.theme.primary).toBe("#E10600");
    expect(s.identity.name_ar.length).toBeGreaterThan(1);
    expect(s.navigation.items.map((i) => i.key)).toEqual([...NAV_KEYS]);
  });
  it("keeps stored order, drops unknown keys and appends missing ones", () => {
    const s = parseSettings([
      { key: "navigation", value: { items: [{ key: "contact", visible: true }, { key: "news", visible: false }, { key: "contact", visible: false }] } },
      { key: "homepage", value: { sections: [{ key: "sponsors", visible: true }] } },
    ]);
    expect(s.navigation.items.slice(0, 2)).toEqual([
      { key: "contact", visible: true },
      { key: "news", visible: false },
    ]);
    expect(s.navigation.items).toHaveLength(NAV_KEYS.length);
    expect(s.homepage.sections[0].key).toBe("sponsors");
    expect(s.homepage.sections).toHaveLength(HOME_SECTION_KEYS.length);
  });
});

describe("admin resource schemas", () => {
  const news = getResource("news")!;
  const schema = buildResourceSchema(news);

  it("requires required fields and normalises empty strings to null", () => {
    const res = schema.safeParse(initialValues(news));
    expect(res.success).toBe(false);
    const ok = schema.parse({ ...initialValues(news), title_ar: "  عنوان  ", status: "draft" }) as Record<string, unknown>;
    expect(ok.title_ar).toBe("عنوان");
    expect(ok.excerpt_ar).toBeNull();
    expect(ok.allow_comments).toBe(true);
    expect(ok.tags).toEqual([]);
  });

  it("rejects invalid slugs, URLs, enum values and relations", () => {
    const base = { ...initialValues(news), title_ar: "x", status: "draft" };
    expect(schema.safeParse({ ...base, slug: "Bad Slug" }).success).toBe(false);
    expect(schema.safeParse({ ...base, cover_url: "javascript:alert(1)" }).success).toBe(false);
    expect(schema.safeParse({ ...base, status: "deleted" }).success).toBe(false);
    expect(schema.safeParse({ ...base, category_id: "1; drop table" }).success).toBe(false);
    expect(schema.safeParse({ ...base, cover_url: "/demo/news-1.svg", slug: "good-slug-2" }).success).toBe(true);
  });

  it("checks number ranges", () => {
    const players = getResource("players")!;
    const s = buildResourceSchema(players);
    const base = { ...initialValues(players), full_name_ar: "لاعب", full_name_en: "Player", position: "FW", status: "active" };
    expect(s.safeParse({ ...base, shirt_number: "10" }).success).toBe(true);
    expect(s.safeParse({ ...base, shirt_number: "100" }).success).toBe(false);
    expect(s.safeParse({ ...base, shirt_number: "7.5" }).success).toBe(false);
  });

  it("every resource definition builds a schema and has unique field names", () => {
    for (const r of RESOURCES) {
      expect(() => buildResourceSchema(r)).not.toThrow();
      const names = r.fields.map((f) => f.name);
      expect(new Set(names).size).toBe(names.length);
    }
  });
});

describe("upload type sniffing", () => {
  const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(16).fill(0)]);
  const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));
  it("recognises real image and video signatures", () => {
    expect(sniffType(bytes(0xff, 0xd8, 0xff, 0xe0))?.mime).toBe("image/jpeg");
    expect(sniffType(bytes(0x89, ...ascii("PNG")))?.mime).toBe("image/png");
    expect(sniffType(bytes(...ascii("RIFF"), 0, 0, 0, 0, ...ascii("WEBP")))?.mime).toBe("image/webp");
    expect(sniffType(bytes(0, 0, 0, 0x20, ...ascii("ftypisom")))?.mime).toBe("video/mp4");
    expect(sniffType(bytes(0, 0, 0, 0x20, ...ascii("ftypavif")))?.mime).toBe("image/avif");
  });
  it("rejects SVG, HTML and scripts disguised as images", () => {
    expect(sniffType(new TextEncoder().encode('<svg onload="alert(1)"></svg>'))).toBeNull();
    expect(sniffType(new TextEncoder().encode("<html><script>x</script>"))).toBeNull();
  });
});
