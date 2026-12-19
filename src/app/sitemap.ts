import type { MetadataRoute } from "next";
import { getPublicClient } from "@/lib/supabase/public";
import { locales } from "@/lib/i18n/config";
import { absoluteUrl } from "@/lib/seo";

export const revalidate = 3600;

const STATIC_PATHS = ["", "/news", "/matches", "/team", "/competitions", "/stats", "/media", "/academy", "/history", "/contact"];

function entry(path: string, lastModified?: string | null, priority = 0.6): MetadataRoute.Sitemap[number] {
  return {
    url: absoluteUrl(`/ar${path}`),
    lastModified: lastModified ? new Date(lastModified) : undefined,
    priority,
    alternates: { languages: Object.fromEntries(locales.map((l) => [l, absoluteUrl(`/${l}${path}`)])) },
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = getPublicClient();
  const now = new Date().toISOString();
  const [news, matches, players, staff, competitions, pages] = await Promise.all([
    supabase.from("news").select("slug, updated_at").eq("status", "published").lte("published_at", now).is("deleted_at", null).order("published_at", { ascending: false }).limit(5000),
    supabase.from("matches").select("slug, updated_at").is("deleted_at", null).limit(5000),
    supabase.from("players").select("slug, updated_at").is("deleted_at", null),
    supabase.from("staff").select("slug, updated_at").is("deleted_at", null),
    supabase.from("competitions").select("slug, updated_at").is("deleted_at", null),
    supabase.from("pages").select("slug, updated_at").eq("is_published", true).is("deleted_at", null),
  ]);

  return [
    ...STATIC_PATHS.map((p) => entry(p, null, p === "" ? 1 : 0.8)),
    ...(news.data ?? []).map((r) => entry(`/news/${r.slug}`, r.updated_at, 0.7)),
    ...(matches.data ?? []).map((r) => entry(`/matches/${r.slug}`, r.updated_at, 0.6)),
    ...(players.data ?? []).map((r) => entry(`/team/players/${r.slug}`, r.updated_at, 0.5)),
    ...(staff.data ?? []).map((r) => entry(`/team/staff/${r.slug}`, r.updated_at, 0.4)),
    ...(competitions.data ?? []).map((r) => entry(`/competitions/${r.slug}`, r.updated_at, 0.6)),
    ...(pages.data ?? []).map((r) => entry(`/pages/${r.slug}`, r.updated_at, 0.3)),
  ];
}
