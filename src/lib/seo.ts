import type { Metadata } from "next";
import { publicEnv } from "@/lib/env";
import type { Locale } from "@/lib/i18n/config";
import type { SiteSettings } from "@/lib/settings/schema";

export function absoluteUrl(path = "/") {
  if (/^https?:\/\//.test(path)) return path;
  return `${publicEnv.siteUrl}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Alternates (hreflang) for a locale-independent path like "/news/slug". */
export function alternatesFor(locale: Locale, path: string): Metadata["alternates"] {
  const p = path === "/" ? "" : path;
  return {
    canonical: absoluteUrl(`/${locale}${p}`),
    languages: { ar: absoluteUrl(`/ar${p}`), en: absoluteUrl(`/en${p}`), "x-default": absoluteUrl(`/ar${p}`) },
  };
}

export function pageMetadata(opts: {
  settings: SiteSettings;
  locale: Locale;
  path: string;
  title?: string;
  description?: string | null;
  image?: string | null;
  type?: "website" | "article" | "profile";
  publishedTime?: string | null;
}): Metadata {
  const { settings, locale } = opts;
  const siteName = locale === "ar" ? settings.identity.name_ar : settings.identity.name_en;
  const description =
    opts.description || (locale === "ar" ? settings.seo.description_ar : settings.seo.description_en) || siteName;
  const image = opts.image || settings.seo.og_image_url || settings.identity.logo_url || "/brand/crest.svg";
  const images = [{ url: absoluteUrl(image) }];
  return {
    title: opts.title,
    description,
    alternates: alternatesFor(locale, opts.path),
    openGraph: {
      type: opts.type ?? "website",
      siteName,
      title: opts.title ?? siteName,
      description,
      url: absoluteUrl(`/${locale}${opts.path === "/" ? "" : opts.path}`),
      locale: locale === "ar" ? "ar_EG" : "en_US",
      images,
      ...(opts.publishedTime ? { publishedTime: opts.publishedTime } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: opts.title ?? siteName,
      description,
      images: images.map((i) => i.url),
      ...(settings.seo.twitter_handle ? { site: settings.seo.twitter_handle } : {}),
    },
  };
}

/** Serialize JSON-LD safely for a <script> tag. */
export function jsonLd(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
