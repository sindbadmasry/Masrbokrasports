import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Trophy } from "lucide-react";
import { getDictionary, isLocale, pick, type Locale } from "@/lib/i18n";
import { getSiteSettings } from "@/lib/settings";
import { getSeasons, listCompetitions } from "@/lib/data/competitions";
import { pageMetadata } from "@/lib/seo";
import { AppImage } from "@/components/ui/app-image";
import { Badge, EmptyState, PageHero, SectionHeader } from "@/components/ui/primitives";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = getDictionary(locale);
  return pageMetadata({ settings: await getSiteSettings(), locale, path: "/competitions", title: dict.competitions.title, description: dict.competitions.subtitle });
}

export default async function CompetitionsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const [seasons, competitions] = await Promise.all([getSeasons(), listCompetitions()]);

  return (
    <>
      <PageHero title={dict.competitions.title} subtitle={dict.competitions.subtitle} />
      <div className="container-site space-y-12 py-12">
        {competitions.length === 0 && <EmptyState title={dict.competitions.empty} />}
        {seasons.map((season) => {
          const list = competitions.filter((c) => c.season_id === season.id);
          if (!list.length) return null;
          return (
            <section key={season.id}>
              <SectionHeader title={`${dict.common.season} ${season.name}`} eyebrow={season.is_current ? dict.competitions.current : dict.competitions.archive} />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((c) => (
                  <Link key={c.id} href={`/${locale}/competitions/${c.slug}`} className="group flex items-center gap-4 rounded-2xl border border-line bg-surface p-5 transition hover:-translate-y-0.5 hover:border-brand/60">
                    <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-surface-3">
                      {c.logo_url ? <AppImage src={c.logo_url} alt="" width={48} height={48} className="h-12 w-12 object-contain" /> : <Trophy className="text-accent" size={28} />}
                    </span>
                    <span className="min-w-0">
                      <Badge tone="brand">{dict.competitions.types[c.type]}</Badge>
                      <span className="mt-2 block truncate text-lg font-black group-hover:text-accent">{pick(c, "name", locale)}</span>
                      {c.rounds_count && <span className="text-xs text-muted">{dict.competitions.rounds}: {c.rounds_count}</span>}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
