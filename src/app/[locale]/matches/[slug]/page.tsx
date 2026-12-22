import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, Clock, MapPin, PlayCircle, Tv, User, Users } from "lucide-react";
import { getDictionary, isLocale, pick, dirOf, type Locale } from "@/lib/i18n";
import { getSiteSettings } from "@/lib/settings";
import { getMatchBySlug } from "@/lib/data/matches";
import { getActivePoll } from "@/lib/data/content";
import { absoluteUrl, jsonLd, pageMetadata } from "@/lib/seo";
import { formatDate, formatNumber, formatTime } from "@/lib/format";
import { embedUrlFor } from "@/lib/video";
import { toGalleryItem } from "@/lib/media";
import { TeamCrest } from "@/components/ui/team-crest";
import { Card, SectionHeader } from "@/components/ui/primitives";
import { MatchStatusBadge } from "@/components/site/match-card";
import { Countdown } from "@/components/site/countdown";
import { LineupList, Pitch, StatsBars, Timeline } from "@/components/site/match-center";
import { LiveRefresher } from "@/components/site/live-refresher";
import { PollWidget } from "@/components/site/poll-widget";
import { MediaGallery } from "@/components/site/media-gallery";

export const revalidate = 30;

export function generateStaticParams() {
  return [];
}

type Params = Promise<{ locale: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const data = await getMatchBySlug(slug);
  if (!data) return {};
  const { match } = data;
  const dict = getDictionary(locale);
  const title = `${pick(match.home, "name", locale)} ${dict.common.vs} ${pick(match.away, "name", locale)}`;
  return pageMetadata({
    settings: await getSiteSettings(),
    locale,
    path: `/matches/${match.slug}`,
    title,
    description: `${pick(match.competition, "name", locale)} · ${formatDate(match.kickoff_at, locale)}`,
  });
}

export default async function MatchPage({ params }: { params: Params }) {
  const { locale: raw, slug } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const data = await getMatchBySlug(slug);
  if (!data) notFound();
  const { match, lineups, events, stats, news, media, pollId } = data;
  const poll = pollId ? await getActivePoll({ pollId }) : null;

  const live = match.status === "live" || match.status === "half_time";
  const showScore = live || match.status === "full_time";
  const homeName = pick(match.home, "name", locale);
  const awayName = pick(match.away, "name", locale);
  const homeLineup = lineups.filter((l) => l.team_id === match.home_team_id);
  const awayLineup = lineups.filter((l) => l.team_id === match.away_team_id);
  const goals = events.filter((e) => ["goal", "penalty_goal", "own_goal"].includes(e.type));
  const stream = embedUrlFor(match.stream_url);
  const highlights = embedUrlFor(match.highlights_url);
  const report = pick(match, "report", locale);

  const eventLd = {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: `${homeName} vs ${awayName}`,
    startDate: match.kickoff_at,
    eventStatus:
      match.status === "cancelled"
        ? "https://schema.org/EventCancelled"
        : match.status === "postponed"
          ? "https://schema.org/EventPostponed"
          : "https://schema.org/EventScheduled",
    location: match.venue ? { "@type": "Place", name: match.venue } : undefined,
    homeTeam: { "@type": "SportsTeam", name: homeName },
    awayTeam: { "@type": "SportsTeam", name: awayName },
    sport: "Soccer",
    url: absoluteUrl(`/${locale}/matches/${match.slug}`),
  };

  const goalsFor = (teamId: string) =>
    goals
      .filter((g) => (g.type === "own_goal" ? g.team_id !== teamId : g.team_id === teamId))
      .map((g) => `${g.player ? pick(g.player, "short_name", locale) : g.player_name ?? ""} ${g.minute}'`);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(eventLd)} />
      <section className="relative overflow-hidden border-b border-line bg-broadcast">
        <div className="container-site relative py-10 sm:py-14">
          <div className="mb-6 flex flex-wrap items-center justify-center gap-3 text-sm text-muted">
            <Link href={`/${locale}/competitions/${match.competition?.slug}`} className="font-bold text-fg hover:text-accent">
              {pick(match.competition, "name", locale)}
            </Link>
            {match.round && <span>· {dict.match.round} {match.round}</span>}
            <MatchStatusBadge status={match.status} minute={match.live_minute} dict={dict} />
          </div>
          <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-3 sm:gap-8">
            <div className="flex flex-col items-center gap-3 text-center">
              <TeamCrest name={homeName} logoUrl={match.home?.logo_url} shortName={match.home?.short_name} size={96} />
              <h1 className="text-lg font-black sm:text-2xl">{homeName}</h1>
              <ul className="space-y-0.5 text-xs text-muted">{goalsFor(match.home_team_id).map((g, i) => <li key={i}>{g}</li>)}</ul>
            </div>
            <div className="pt-4 text-center">
              {showScore ? (
                <p className="text-5xl font-black tabular-nums sm:text-7xl" dir="ltr">
                  {match.home_score ?? 0}<span className="mx-2 text-muted">-</span>{match.away_score ?? 0}
                </p>
              ) : (
                <p className="text-3xl font-black sm:text-4xl" dir="ltr">{formatTime(match.kickoff_at, locale)}</p>
              )}
              {match.home_penalties !== null && match.away_penalties !== null && (
                <p className="mt-1 text-sm text-muted">{dict.match.penalties}: {match.home_penalties} - {match.away_penalties}</p>
              )}
              <div className="mt-3">
                <LiveRefresher active={live} label={dict.match.liveUpdating} />
              </div>
            </div>
            <div className="flex flex-col items-center gap-3 text-center">
              <TeamCrest name={awayName} logoUrl={match.away?.logo_url} shortName={match.away?.short_name} size={96} />
              <h2 className="text-lg font-black sm:text-2xl">{awayName}</h2>
              <ul className="space-y-0.5 text-xs text-muted">{goalsFor(match.away_team_id).map((g, i) => <li key={i}>{g}</li>)}</ul>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted">
            <span className="flex items-center gap-1.5"><CalendarDays size={15} /> {formatDate(match.kickoff_at, locale, { weekday: "long" })}</span>
            <span className="flex items-center gap-1.5"><Clock size={15} /> {formatTime(match.kickoff_at, locale)}</span>
            {match.venue && <span className="flex items-center gap-1.5"><MapPin size={15} /> {match.venue}</span>}
            {match.referee && <span className="flex items-center gap-1.5"><User size={15} /> {dict.match.referee}: {match.referee}</span>}
            {match.attendance !== null && <span className="flex items-center gap-1.5"><Users size={15} /> {dict.match.attendance}: {formatNumber(match.attendance, locale)}</span>}
          </div>
          {match.status === "scheduled" && new Date(match.kickoff_at) > new Date() && (
            <div className="mx-auto mt-8 max-w-md">
              <Countdown target={match.kickoff_at} labels={dict.home.countdown} />
            </div>
          )}
        </div>
      </section>

      <div className="container-site space-y-12 py-12">
        {stream && live && (
          <section>
            <SectionHeader title={dict.match.watchLive} />
            <div className="overflow-hidden rounded-2xl border border-line">
              <iframe src={stream} title={dict.match.watchLive} className="aspect-video w-full" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
            </div>
          </section>
        )}
        {!stream && live && match.stream_url && (
          <a href={match.stream_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-live px-5 py-3 font-bold">
            <Tv size={18} /> {dict.match.watchLive}
          </a>
        )}

        <div className="grid gap-8 lg:grid-cols-2">
          <section>
            <SectionHeader title={dict.match.timeline} />
            <Card className="p-5">
              <Timeline events={events} homeTeamId={match.home_team_id} locale={locale} dict={dict} />
            </Card>
          </section>
          <section>
            <SectionHeader title={dict.match.statistics} />
            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between text-sm font-black">
                <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-brand" /> {homeName}</span>
                <span className="flex items-center gap-2">{awayName} <span className="h-3 w-3 rounded-full bg-slate-200" /></span>
              </div>
              <StatsBars home={stats.find((s) => s.team_id === match.home_team_id)} away={stats.find((s) => s.team_id === match.away_team_id)} dict={dict} />
            </Card>
          </section>
        </div>

        <section>
          <SectionHeader title={dict.match.lineups} />
          <div className="grid gap-6 lg:grid-cols-[1fr_minmax(0,520px)_1fr]">
            <Card className="p-5">
              <h3 className="mb-3 flex items-center justify-between font-black">
                {homeName}
                {match.home_formation && <span className="rounded-lg bg-brand px-2 py-0.5 text-xs" dir="ltr">{match.home_formation}</span>}
              </h3>
              <LineupList lineup={homeLineup} locale={locale} dict={dict} coach={match.home_coach} />
            </Card>
            <Pitch homeLineup={homeLineup} awayLineup={awayLineup} homeFormation={match.home_formation} awayFormation={match.away_formation} locale={locale} />
            <Card className="p-5">
              <h3 className="mb-3 flex items-center justify-between font-black">
                {awayName}
                {match.away_formation && <span className="rounded-lg bg-slate-200 px-2 py-0.5 text-xs text-black" dir="ltr">{match.away_formation}</span>}
              </h3>
              <LineupList lineup={awayLineup} locale={locale} dict={dict} coach={match.away_coach} />
            </Card>
          </div>
        </section>

        {(report || highlights) && (
          <div className="grid gap-8 lg:grid-cols-2">
            {report && (
              <section>
                <SectionHeader title={dict.match.report} />
                <Card className="p-5"><p className="whitespace-pre-line leading-loose text-fg/90">{report}</p></Card>
              </section>
            )}
            {highlights && (
              <section>
                <SectionHeader title={dict.match.highlights} />
                <div className="overflow-hidden rounded-2xl border border-line">
                  <iframe src={highlights} title={dict.match.highlights} className="aspect-video w-full" allowFullScreen loading="lazy" />
                </div>
              </section>
            )}
          </div>
        )}
        {!highlights && match.highlights_url && (
          <a href={match.highlights_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-surface-3 px-5 py-3 font-bold">
            <PlayCircle size={18} /> {dict.match.highlights}
          </a>
        )}

        {poll && (
          <section className="max-w-2xl">
            <SectionHeader title={dict.match.manOfTheMatch} />
            <PollWidget
              pollId={poll.id}
              question={pick(poll, "question", locale)}
              closed={poll.closed}
              showResults={poll.show_results}
              options={poll.options.map((o) => ({ id: o.id, label: o.player ? pick(o.player, "full_name", locale) : pick(o, "label", locale), image: o.player?.photo_url ?? null, votes: o.votes }))}
              labels={{ ...dict.fan, error: dict.errors.server, rateLimited: dict.errors.rateLimited, staticNote: dict.common.staticFormNotice }}
            />
          </section>
        )}

        {media.length > 0 && (
          <section>
            <SectionHeader title={dict.media.title} />
            <MediaGallery
              items={media.map((m) => toGalleryItem(m, locale))}
              dir={dirOf(locale)}
              labels={{ close: dict.nav.close, previous: dict.common.previous, next: dict.common.next, play: dict.media.play, openOriginal: dict.media.openOriginal }}
            />
          </section>
        )}

        {news.length > 0 && (
          <section>
            <SectionHeader title={dict.match.relatedNews} />
            <ul className="grid gap-3 sm:grid-cols-2">
              {news.map((n) => (
                <li key={n.id}>
                  <Link href={`/${locale}/news/${n.slug}`} className="block rounded-xl border border-line bg-surface p-4 font-bold hover:border-brand">
                    {pick(n, "title", locale)}
                    <span className="mt-1 block text-xs font-normal text-muted">{formatDate(n.published_at, locale)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
