import { getPublicClient } from "@/lib/supabase/public";
import { getSiteSettings } from "@/lib/settings";
import { isLocale, pick, type Locale } from "@/lib/i18n/config";
import { absoluteUrl } from "@/lib/seo";
import { stripHtml } from "@/lib/format";
import { publicEnv } from "@/lib/env";

export const revalidate = 600;

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

/** RSS 2.0 feed of published news. `?lang=en` switches language (default: site default locale). */
export async function GET(request: Request) {
  const lang = new URL(request.url).searchParams.get("lang");
  const locale: Locale = isLocale(lang ?? "") ? (lang as Locale) : (publicEnv.defaultLocale as Locale);
  const settings = await getSiteSettings();
  const { data } = await getPublicClient()
    .from("news")
    .select("slug, title_ar, title_en, excerpt_ar, excerpt_en, content_ar, content_en, published_at, cover_url")
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .is("deleted_at", null)
    .order("published_at", { ascending: false })
    .limit(30);

  const siteName = locale === "ar" ? settings.identity.name_ar : settings.identity.name_en;
  const items = (data ?? [])
    .map((n) => {
      const link = absoluteUrl(`/${locale}/news/${n.slug}`);
      const title = pick(n, "title", locale);
      const description = pick(n, "excerpt", locale) || stripHtml(pick(n, "content", locale), 300);
      return `<item><title>${esc(title)}</title><link>${esc(link)}</link><guid isPermaLink="true">${esc(link)}</guid>${
        n.published_at ? `<pubDate>${new Date(n.published_at).toUTCString()}</pubDate>` : ""
      }<description>${esc(description)}</description>${
        n.cover_url ? `<enclosure url="${esc(absoluteUrl(n.cover_url))}" type="image/${n.cover_url.endsWith(".svg") ? "svg+xml" : "jpeg"}" length="0"/>` : ""
      }</item>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${esc(siteName)}</title><link>${esc(
    absoluteUrl(`/${locale}`),
  )}</link><atom:link href="${esc(absoluteUrl(`/feed.xml?lang=${locale}`))}" rel="self" type="application/rss+xml"/><description>${esc(
    (locale === "ar" ? settings.seo.description_ar : settings.seo.description_en) || siteName,
  )}</description><language>${locale}</language>${items}</channel></rss>`;

  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=600" } });
}
