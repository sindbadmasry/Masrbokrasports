import { z } from "zod";

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex color like #E10600");
const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || v.startsWith("/") || /^https?:\/\//.test(v), "Must be a URL (https://…) or a site path (/…)")
  .default("");

export const NAV_KEYS = [
  "home",
  "news",
  "matches",
  "team",
  "competitions",
  "stats",
  "media",
  "academy",
  "history",
  "contact",
] as const;
export type NavKey = (typeof NAV_KEYS)[number];

export const NAV_PATHS: Record<NavKey, string> = {
  home: "/",
  news: "/news",
  matches: "/matches",
  team: "/team",
  competitions: "/competitions",
  stats: "/stats",
  media: "/media",
  academy: "/academy",
  history: "/history",
  contact: "/contact",
};

export const HOME_SECTION_KEYS = [
  "hero",
  "latest_news",
  "match_center",
  "team_stats",
  "featured_players",
  "media",
  "standings",
  "poll",
  "sponsors",
] as const;
export type HomeSectionKey = (typeof HOME_SECTION_KEYS)[number];

export const identitySchema = z.object({
  name_ar: z.string().trim().min(2).max(120).default("نادي كرة القدم"),
  name_en: z.string().trim().min(2).max(120).default("Football Club"),
  short_name: z.string().trim().max(5).default("FC"),
  slogan_ar: z.string().trim().max(200).default(""),
  slogan_en: z.string().trim().max(200).default(""),
  logo_url: optionalUrl,
  founded_year: z.coerce.number().int().min(1850).max(2100).nullable().default(null),
});

export const themeSchema = z.object({
  primary: hex.default("#E10600"),
  accent: hex.default("#F5B700"),
  font: z.enum(["cairo", "ibm_plex"]).default("cairo"),
});

export const localizationSchema = z.object({
  default_locale: z.enum(["ar", "en"]).default("ar"),
});

export const socialSchema = z.object({
  facebook: optionalUrl,
  x: optionalUrl,
  instagram: optionalUrl,
  youtube: optionalUrl,
  tiktok: optionalUrl,
});

export const contactSchema = z.object({
  email: z.union([z.literal(""), z.string().trim().email()]).default(""),
  phone: z.string().trim().max(40).default(""),
  address_ar: z.string().trim().max(300).default(""),
  address_en: z.string().trim().max(300).default(""),
  map_url: optionalUrl,
});

export const seoSchema = z.object({
  title_ar: z.string().trim().max(120).default(""),
  title_en: z.string().trim().max(120).default(""),
  description_ar: z.string().trim().max(300).default(""),
  description_en: z.string().trim().max(300).default(""),
  keywords: z.string().trim().max(300).default(""),
  og_image_url: optionalUrl,
  twitter_handle: z.string().trim().max(40).default(""),
});

export const homepageSchema = z.object({
  hero_count: z.coerce.number().int().min(1).max(8).default(5),
  featured_competition_id: z.string().uuid().nullable().default(null),
  sections: z
    .array(z.object({ key: z.enum(HOME_SECTION_KEYS), visible: z.boolean() }))
    .default(HOME_SECTION_KEYS.map((key) => ({ key, visible: true }))),
});

export const navigationSchema = z.object({
  items: z
    .array(
      z.object({
        key: z.enum(NAV_KEYS),
        visible: z.boolean(),
        label_ar: z.string().trim().max(40).optional(),
        label_en: z.string().trim().max(40).optional(),
      }),
    )
    .default(NAV_KEYS.map((key) => ({ key, visible: true }))),
});

export const settingsSchemas = {
  identity: identitySchema,
  theme: themeSchema,
  localization: localizationSchema,
  social: socialSchema,
  contact: contactSchema,
  seo: seoSchema,
  homepage: homepageSchema,
  navigation: navigationSchema,
} as const;

export type SettingsKey = keyof typeof settingsSchemas;
export type SiteSettings = { [K in SettingsKey]: z.infer<(typeof settingsSchemas)[K]> };

/** Parse raw rows from site_settings, falling back to defaults per field. */
export function parseSettings(rows: { key: string; value: unknown }[]): SiteSettings {
  const byKey = new Map(rows.map((r) => [r.key, r.value]));
  const out = {} as Record<string, unknown>;
  for (const key of Object.keys(settingsSchemas) as SettingsKey[]) {
    const schema = settingsSchemas[key];
    const parsed = schema.safeParse(byKey.get(key) ?? {});
    out[key] = parsed.success ? parsed.data : schema.parse({});
  }
  const settings = out as SiteSettings;
  settings.navigation.items = normalizeOrderedKeys(settings.navigation.items, NAV_KEYS, (key) => ({ key, visible: true }));
  settings.homepage.sections = normalizeOrderedKeys(settings.homepage.sections, HOME_SECTION_KEYS, (key) => ({
    key,
    visible: true,
  }));
  return settings;
}

/** Keep stored order, drop unknown/duplicate keys and append any missing ones. */
export function normalizeOrderedKeys<K extends string, T extends { key: K }>(
  items: T[],
  allKeys: readonly K[],
  make: (key: K) => T,
): T[] {
  const seen = new Set<K>();
  const result: T[] = [];
  for (const item of items) {
    if (allKeys.includes(item.key) && !seen.has(item.key)) {
      seen.add(item.key);
      result.push(item);
    }
  }
  for (const key of allKeys) if (!seen.has(key)) result.push(make(key));
  return result;
}
