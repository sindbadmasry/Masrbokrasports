import { STATIC_PREVIEW } from "@/lib/static-preview";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary, isLocale, pick, type Locale } from "@/lib/i18n";
import { getSiteSettings } from "@/lib/settings";
import { getOwnTeam, listMatches, type MatchListItem } from "@/lib/data/matches";
import { getCurrentSeason, getSeasons, listCompetitions } from "@/lib/data/competitions";
import { pageMetadata } from "@/lib/seo";
import { formatDate } from "@/lib/format";
import { MatchRow } from "@/components/site/match-card";
import { EmptyState, PageHero } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

type SP = Promise<{ view?: string; competition?: string; season?: string }>;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = getDictionary(locale);
  return pageMetadata({ settings: await getSiteSettings(), locale, path: "/matches", title: dict.nav.matches });
}

export default async function MatchesPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: SP }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const sp = await searchParams;
  const view = STATIC_PREVIEW ? "all" : sp.view === "results" ? "results" : sp.view === "all" ? "all" : "upcoming";

  const [seasons, current, own] = await Promise.all([getSeasons(), getCurrentSeason(), getOwnTeam()]);
  const seasonId = seasons.find((s) => s.id === sp.season)?.id ?? current?.id;
  const competitions = await listCompetitions(seasonId);
  const competitionId = competitions.find((c) => c.slug === sp.competition)?.id;
  const matches = await listMatches({ view, seasonId, competitionId });

  // Group by month for a broadcast-style fixtures list
  const groups = new Map<string, MatchListItem[]>();
  for (const m of matches) {
    const key = m.kickoff_at.slice(0, 7);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(m);
  }

  const href = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { view, competition: sp.competition, season: sp.season, ...over };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    return `/${locale}/matches?${p.toString()}`;
  };

  const tabs = [
    { key: "upcoming", label: dict.match.upcoming },
    { key: "results", label: dict.match.results },
    { key: "all", label: dict.match.fixtures },
  ];

  return (
    <>
      <PageHero title={dict.nav.matches} subtitle={own ? pick(own, "name", locale) : undefined} />
      <div className="container-site py-10">
        {!STATIC_PREVIEW && <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div role="tablist" className="flex gap-1 rounded-2xl border border-line bg-surface p-1">
            {tabs.map((t) => (
              <Link
                key={t.key}
                role="tab"
                aria-selected={view === t.key}
                href={href({ view: t.key })}
                className={cn("flex-1 rounded-xl px-5 py-2.5 text-center text-sm font-bold lg:flex-none", view === t.key ? "bg-brand text-white" : "hover:bg-white/5")}
              >
                {t.label}
              </Link>
            ))}
          </div>
          <form method="get" action={`/${locale}/matches`} className="flex flex-wrap gap-2">
            <input type="hidden" name="view" value={view} />
            <label className="sr-only" htmlFor="season">{dict.common.season}</label>
            <select id="season" name="season" defaultValue={seasonId} className="rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-sm">
              {seasons.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <label className="sr-only" htmlFor="competition">{dict.common.competition}</label>
            <select id="competition" name="competition" defaultValue={sp.competition ?? ""} className="rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-sm">
              <option value="">{dict.common.all}</option>
              {competitions.map((c) => (
                <option key={c.id} value={c.slug}>{pick(c, "name", locale)}</option>
              ))}
            </select>
            <button type="submit" className="rounded-xl bg-surface-3 px-4 text-sm font-bold hover:bg-white/15">{dict.common.filter}</button>
          </form>
        </div>}

        {matches.length === 0 ? (
          <EmptyState title={view === "results" ? dict.home.noResults : dict.home.noUpcoming} />
        ) : (
          <div className="space-y-10">
            {[...groups].map(([month, list]) => (
              <section key={month}>
                <h2 className="mb-4 text-lg font-black text-accent">{formatDate(`${month}-15T12:00:00Z`, locale, { day: undefined })}</h2>
                <div className="grid gap-3 md:grid-cols-2">
                  {list.map((m) => (
                    <MatchRow key={m.id} match={m} locale={locale} dict={dict} ownTeamId={own?.id} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
