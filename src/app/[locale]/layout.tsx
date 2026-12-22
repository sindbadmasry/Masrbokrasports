import { STATIC_PREVIEW, withBasePath } from "@/lib/static-preview";
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { fontVariables, fontVar } from "../fonts";
import { getDictionary, isLocale, locales, dirOf, type Locale } from "@/lib/i18n";
import { getSiteSettings, isDemoDataPresent, NAV_PATHS } from "@/lib/settings";
import { getTickerMatches } from "@/lib/data/matches";
import { getFooterPages, getNotifications } from "@/lib/data/content";
import { SiteHeader, type NavItem } from "@/components/site/header";
import { SiteFooter } from "@/components/site/footer";
import { MatchTicker } from "@/components/site/match-ticker";
import { ViewTracker } from "@/components/site/view-tracker";
import { pick } from "@/lib/i18n/config";
import { publicEnv } from "@/lib/env";
import { absoluteUrl, jsonLd } from "@/lib/seo";

export const revalidate = 60;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  themeColor: "#06080d",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const s = await getSiteSettings();
  const name = locale === "ar" ? s.identity.name_ar : s.identity.name_en;
  const title = (locale === "ar" ? s.seo.title_ar : s.seo.title_en) || name;
  return {
    metadataBase: new URL(publicEnv.siteUrl),
    title: { default: title, template: `%s | ${name}` },
    description: locale === "ar" ? s.seo.description_ar : s.seo.description_en,
    keywords: s.seo.keywords,
    applicationName: name,
    icons: { icon: withBasePath(s.identity.logo_url || "/brand/crest.svg") },
    alternates: {
      canonical: absoluteUrl(`/${locale}`),
      languages: { ar: absoluteUrl("/ar"), en: absoluteUrl("/en") },
      types: { "application/rss+xml": absoluteUrl(`/feed.xml?lang=${locale}`) },
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);

  const [settings, ticker, pages, notifications, demo] = await Promise.all([
    getSiteSettings(),
    getTickerMatches(),
    getFooterPages(),
    getNotifications(),
    isDemoDataPresent(),
  ]);

  const siteName = locale === "ar" ? settings.identity.name_ar : settings.identity.name_en;
  const slogan = locale === "ar" ? settings.identity.slogan_ar : settings.identity.slogan_en;
  const logo = settings.identity.logo_url || "/brand/crest.svg";
  const nav: NavItem[] = settings.navigation.items
    .filter((i) => i.visible)
    .map((i) => ({
      key: i.key,
      href: `/${locale}${NAV_PATHS[i.key] === "/" ? "" : NAV_PATHS[i.key]}`,
      label: (locale === "ar" ? i.label_ar : i.label_en) || dict.nav[i.key],
    }));

  const themeCss = `:root{--brand:${settings.theme.primary};--brand-accent:${settings.theme.accent};--font-body:${fontVar(settings.theme.font)};}`;

  const orgLd = {
    "@context": "https://schema.org",
    "@type": "SportsTeam",
    name: siteName,
    sport: "Soccer",
    url: absoluteUrl(`/${locale}`),
    logo: absoluteUrl(logo),
    ...(settings.identity.founded_year ? { foundingDate: String(settings.identity.founded_year) } : {}),
    sameAs: Object.values(settings.social).filter(Boolean),
  };

  return (
    <html lang={locale} dir={dirOf(locale)} data-scroll-behavior="smooth" className={fontVariables}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeCss }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(orgLd)} />
      </head>
      <body className="min-h-dvh">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-[100] focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2">
          {dict.nav.skipToContent}
        </a>
        {STATIC_PREVIEW && (
          <div role="note" className="bg-surface-3 px-4 py-1.5 text-center text-xs font-bold text-white">
            {dict.common.staticBanner}
          </div>
        )}
        {demo && (
          <div role="note" className="bg-accent px-4 py-1.5 text-center text-xs font-bold text-black">
            {dict.common.demoBanner}
          </div>
        )}
        <SiteHeader
          locale={locale}
          siteName={siteName}
          logoUrl={logo}
          nav={nav}
          social={settings.social}
          labels={{
            search: dict.nav.search,
            menu: dict.nav.menu,
            close: dict.nav.close,
            notifications: dict.nav.notifications,
            switchTo: dict.meta.switchTo,
            switchShort: dict.meta.switchToShort,
            noData: dict.common.noData,
          }}
          notifications={notifications.map((n) => ({
            id: n.id,
            title: pick(n, "title", locale),
            link: n.link,
            date: n.published_at,
          }))}
        />
        <MatchTicker matches={ticker} locale={locale} dict={dict} />
        <main id="main">{children}</main>
        <SiteFooter
          locale={locale}
          dict={dict}
          siteName={siteName}
          slogan={slogan}
          logoUrl={logo}
          nav={nav}
          social={settings.social}
          contact={{
            email: settings.contact.email,
            phone: settings.contact.phone,
            address: locale === "ar" ? settings.contact.address_ar : settings.contact.address_en,
          }}
          pages={pages.map((p) => ({ slug: p.slug, title: pick(p, "title", locale) }))}
        />
        <ViewTracker />
      </body>
    </html>
  );
}
