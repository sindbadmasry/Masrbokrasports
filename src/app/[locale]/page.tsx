import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import { getDictionary, isLocale, pick, dirOf, type Locale } from "@/lib/i18n";
import { getSiteSettings, type HomeSectionKey } from "@/lib/settings";
import { getHeroNews, getLatestNews } from "@/lib/data/news";
import { getLastResults, getNextMatch, getOwnMatchesForStats, getOwnTeam } from "@/lib/data/matches";
import { getCurrentSeason, getFeaturedLeague, getStandings } from "@/lib/data/competitions";
import { getSeasonTotals, listPlayers } from "@/lib/data/people";
import { getActivePoll, getSponsors, listMedia } from "@/lib/data/content";
import { computeTeamRecord } from "@/lib/domain/team-stats";
import { formatDate, formatNumber, formatPercent, formatTime } from "@/lib/format";
import { isOptimizable } from "@/lib/images";
import { toGalleryItem } from "@/lib/media";
import { pageMetadata } from "@/lib/seo";
import { HeroSlider } from "@/components/site/hero-slider";
import { NewsCard } from "@/components/site/news-card";
import { MatchRow, MatchStatusBadge, FormBadges } from "@/components/site/match-card";
import { Countdown } from "@/components/site/countdown";
import { StandingsTable } from "@/components/site/standings-table";
import { PlayerCard } from "@/components/site/player-card";
import { MediaGallery } from "@/components/site/media-gallery";
import { PollWidget } from "@/components/site/poll-widget";
import { TeamCrest } from "@/components/ui/team-crest";
import { AppImage } from "@/components/ui/app-image";
import { ButtonLink, Card, EmptyState, SectionHeader } from "@/components/ui/primitives";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const settings = await getSiteSettings();
  return { ...pageMetadata({ settings, locale, path: "/" }), title: undefined };
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const settings = await getSiteSettings();

  const [hero, latest, next, results, own, season, poll, sponsors, media, players] = await Promise.all([
    getHeroNews(settings.homepage.hero_count),
    getLatestNews(9),
    getNextMatch(),
    getLastResults(4),
    getOwnTeam(),
    getCurrentSeason(),
    getActivePoll(),
    getSponsors(),
    listMedia({ pageSize: 8 }),
    listPlayers(),
  ]);
  const [league, { matches: ownMatches }, totals] = await Promise.all([
    getFeaturedLeague(settings.homepage.featured_competition_id),
    getOwnMatchesForStats(),
    getSeasonTotals(season?.id ?? null),
  ]);
  const standings = league ? await getStandings(league.id) : [];
  const seasonMatches = ownMatches.filter((m) => !season || m.competition?.season_id === season.id);
  const record = own ? computeTeamRecord(own.id, seasonMatches) : null;

  const heroIds = new Set(hero.map((h) => h.id));
  const latestGrid = latest.filter((n) => !heroIds.has(n.id)).slice(0, 7);
  const newsForGrid = latestGrid.length >= 3 ? latestGrid : latest.slice(0, 7);

  const featured = players
    .filter((p) => p.is_featured)
    .concat(players.filter((p) => !p.is_featured))
    .slice(0, 4);

  const sections: Record<HomeSectionKey, React.ReactNode> = {
    hero: hero.length ? (
      <HeroSlider
        key="hero"
        dir={dirOf(locale)}
        labels={{ readMore: dict.common.readMore, breaking: dict.home.breaking, previous: dict.common.previous, next: dict.common.next }}
        slides={hero.map((n) => ({
          id: n.id,
          href: `/${locale}/news/${n.slug}`,
          title: pick(n, "title", locale),
          excerpt: pick(n, "excerpt", locale),
          image: n.cover_url,
          imageOptimized: isOptimizable(n.cover_url),
          category: n.category ? pick(n.category, "name", locale) : null,
          categoryColor: n.category?.color ?? null,
          date: formatDate(n.published_at, locale),
          breaking: n.is_breaking,
        }))}
      />
    ) : null,

    latest_news: (
      <section key="latest_news" className="container-site py-14">
        <SectionHeader title={dict.home.latestNews} action={<ButtonLink href={`/${locale}/news`} variant="outline" size="sm">{dict.common.viewAll}</ButtonLink>} />
        {newsForGrid.length === 0 ? (
          <EmptyState title={dict.news.empty} />
        ) : (
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <NewsCard news={newsForGrid[0]} locale={locale} variant="large" breakingLabel={dict.home.breaking} />
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
              {newsForGrid.slice(1, 3).map((n) => (
                <NewsCard key={n.id} news={n} locale={locale} variant="horizontal" breakingLabel={dict.home.breaking} />
              ))}
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:col-span-12 lg:grid-cols-4">
              {newsForGrid.slice(3, 7).map((n) => (
                <NewsCard key={n.id} news={n} locale={locale} breakingLabel={dict.home.breaking} />
              ))}
            </div>
          </div>
        )}
      </section>
    ),

    match_center: (
      <section key="match_center" className="border-y border-line bg-surface/50 py-14">
        <div className="container-site">
          <SectionHeader title={dict.home.matchCenter} action={<ButtonLink href={`/${locale}/matches`} variant="outline" size="sm">{dict.common.viewAll}</ButtonLink>} />
          <div className="grid gap-6 lg:grid-cols-5">
            <Card className="relative overflow-hidden p-6 lg:col-span-3">
              <div aria-hidden className="absolute inset-0 bg-broadcast opacity-80" />
              <div className="relative">
                <p className="mb-5 text-sm font-black text-accent">{dict.home.nextMatch}</p>
                {next ? (
                  <>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
                      <span className="font-bold">
                        {pick(next.competition, "name", locale)}
                        {next.round && ` · ${dict.match.round} ${next.round}`}
                      </span>
                      <MatchStatusBadge status={next.status} minute={next.live_minute} dict={dict} />
                    </div>
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
                      <div className="flex flex-col items-center gap-3 text-center">
                        <TeamCrest name={pick(next.home, "name", locale)} logoUrl={next.home?.logo_url} shortName={next.home?.short_name} size={84} />
                        <span className="font-black sm:text-lg">{pick(next.home, "name", locale)}</span>
                      </div>
                      <div className="text-center">
                        {next.status === "live" || next.status === "half_time" ? (
                          <span className="text-4xl font-black tabular-nums" dir="ltr">
                            {next.home_score ?? 0} - {next.away_score ?? 0}
                          </span>
                        ) : (
                          <span className="text-3xl font-black text-muted">{dict.common.vs}</span>
                        )}
                      </div>
                      <div className="flex flex-col items-center gap-3 text-center">
                        <TeamCrest name={pick(next.away, "name", locale)} logoUrl={next.away?.logo_url} shortName={next.away?.short_name} size={84} />
                        <span className="font-black sm:text-lg">{pick(next.away, "name", locale)}</span>
                      </div>
                    </div>
                    <div className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-muted">
                      <span className="flex items-center gap-1.5"><CalendarDays size={15} /> {formatDate(next.kickoff_at, locale, { weekday: "long" })}</span>
                      <span className="flex items-center gap-1.5"><Clock size={15} /> {formatTime(next.kickoff_at, locale)}</span>
                      {next.venue && <span className="flex items-center gap-1.5"><MapPin size={15} /> {next.venue}</span>}
                    </div>
                    {next.status === "scheduled" && (
                      <div className="mx-auto mt-6 max-w-md">
                        <Countdown target={next.kickoff_at} labels={dict.home.countdown} />
                      </div>
                    )}
                    <div className="mt-6 text-center">
                      <ButtonLink href={`/${locale}/matches/${next.slug}`}>{dict.home.matchDetails}</ButtonLink>
                    </div>
                  </>
                ) : (
                  <EmptyState title={dict.home.noUpcoming} />
                )}
              </div>
            </Card>
            <div className="space-y-3 lg:col-span-2">
              <p className="text-sm font-black text-accent">{dict.home.lastResults}</p>
              {results.length === 0 ? (
                <EmptyState title={dict.home.noResults} />
              ) : (
                results.map((m) => <MatchRow key={m.id} match={m} locale={locale} dict={dict} ownTeamId={own?.id} />)
              )}
            </div>
          </div>
        </div>
      </section>
    ),

    team_stats: record ? (
      <section key="team_stats" className="container-site py-14">
        <SectionHeader
          title={dict.home.seasonStats}
          eyebrow={season?.name}
          action={<ButtonLink href={`/${locale}/stats`} variant="outline" size="sm">{dict.common.viewAll}</ButtonLink>}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {[
            { l: dict.stats.played, v: formatNumber(record.played, locale) },
            { l: dict.stats.wins, v: formatNumber(record.wins, locale), c: "text-green-400" },
            { l: dict.stats.draws, v: formatNumber(record.draws, locale) },
            { l: dict.stats.losses, v: formatNumber(record.losses, locale), c: "text-red-400" },
            { l: dict.stats.goalsFor, v: formatNumber(record.goalsFor, locale) },
            { l: dict.stats.goalsAgainst, v: formatNumber(record.goalsAgainst, locale) },
            { l: dict.stats.points, v: formatNumber(record.points, locale), c: "text-accent" },
            { l: dict.stats.winRate, v: formatPercent(record.winRate, locale) },
          ].map((s) => (
            <Card key={s.l} className="p-4 text-center">
              <p className={`text-3xl font-black tabular-nums ${s.c ?? ""}`}>{s.v}</p>
              <p className="mt-1 text-xs font-bold text-muted">{s.l}</p>
            </Card>
          ))}
        </div>
        {record.form.length > 0 && (
          <p className="mt-4 flex items-center gap-3 text-sm text-muted">
            {dict.stats.form}: <FormBadges form={record.form} />
          </p>
        )}
      </section>
    ) : null,

    featured_players: featured.length ? (
      <section key="featured_players" className="container-site py-14">
        <SectionHeader title={dict.home.featuredPlayers} action={<ButtonLink href={`/${locale}/team`} variant="outline" size="sm">{dict.common.viewAll}</ButtonLink>} />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {featured.map((p) => {
            const t = totals.get(p.id);
            return (
              <PlayerCard
                key={p.id}
                player={p}
                locale={locale}
                dict={dict}
                stats={[
                  { label: dict.stats.appearances, value: t?.appearances ?? 0 },
                  { label: dict.stats.goals, value: t?.goals ?? 0 },
                  { label: dict.stats.assists, value: t?.assists ?? 0 },
                ]}
              />
            );
          })}
        </div>
      </section>
    ) : null,

    media: media.items.length ? (
      <section key="media" className="border-y border-line bg-surface/50 py-14">
        <div className="container-site">
          <SectionHeader title={dict.home.mediaCenter} action={<ButtonLink href={`/${locale}/media`} variant="outline" size="sm">{dict.common.viewAll}</ButtonLink>} />
          <MediaGallery
            items={media.items.map((m) => toGalleryItem(m, locale))}
            dir={dirOf(locale)}
            labels={{ close: dict.nav.close, previous: dict.common.previous, next: dict.common.next, play: dict.media.play, openOriginal: dict.media.openOriginal }}
          />
        </div>
      </section>
    ) : null,

    standings: league && standings.length ? (
      <section key="standings" className="container-site py-14">
        <SectionHeader
          title={dict.home.standings}
          eyebrow={pick(league, "name", locale)}
          action={<ButtonLink href={`/${locale}/competitions/${league.slug}`} variant="outline" size="sm">{dict.common.viewAll}</ButtonLink>}
        />
        <StandingsTable rows={standings} locale={locale} dict={dict} compact />
      </section>
    ) : null,

    poll: poll ? (
      <section key="poll" className="container-site py-14">
        <SectionHeader title={dict.home.fanZone} />
        <div className="max-w-2xl">
          <PollWidget
            pollId={poll.id}
            question={pick(poll, "question", locale)}
            closed={poll.closed}
            showResults={poll.show_results}
            options={poll.options.map((o) => ({
              id: o.id,
              label: o.player ? pick(o.player, "full_name", locale) : pick(o, "label", locale),
              image: o.player?.photo_url ?? null,
              votes: o.votes,
            }))}
            labels={{ ...dict.fan, error: dict.errors.server, rateLimited: dict.errors.rateLimited, staticNote: dict.common.staticFormNotice }}
          />
        </div>
      </section>
    ) : null,

    sponsors: sponsors.length ? (
      <section key="sponsors" className="border-t border-line py-12">
        <div className="container-site">
          <h2 className="mb-8 text-center text-sm font-black tracking-[0.25em] text-muted uppercase">{dict.home.sponsors}</h2>
          <ul className="flex flex-wrap items-center justify-center gap-x-12 gap-y-8">
            {sponsors.map((s) => {
              const logo = s.logo_url ? (
                <AppImage src={s.logo_url} alt={s.name} width={s.tier === "main" ? 200 : 150} height={60} className="h-14 w-auto max-w-[220px] object-contain opacity-70 grayscale transition hover:opacity-100 hover:grayscale-0" />
              ) : (
                <span className="text-lg font-black text-muted">{s.name}</span>
              );
              return (
                <li key={s.id}>
                  {s.website_url ? (
                    <a href={s.website_url} target="_blank" rel="noopener noreferrer sponsored" aria-label={s.name}>{logo}</a>
                  ) : (
                    logo
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    ) : null,
  };

  return (
    <>
      {settings.homepage.sections.filter((s) => s.visible).map((s) => sections[s.key])}
      {!hero.length && !latest.length && !next && (
        <div className="container-site py-20">
          <EmptyState title={dict.common.noData} />
        </div>
      )}
    </>
  );
}
