import { STATIC_PREVIEW } from "@/lib/static-preview";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary, isLocale, pick, type Locale } from "@/lib/i18n";
import { getSiteSettings } from "@/lib/settings";
import { getOwnMatchesForStats } from "@/lib/data/matches";
import { getSeasons, getCurrentSeason } from "@/lib/data/competitions";
import { getSeasonTotals, listPlayers, type SeasonTotals } from "@/lib/data/people";
import { computeTeamRecord, recordsBy, type TeamRecord } from "@/lib/domain/team-stats";
import { formatNumber, formatPercent, formatShortDate } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";
import { GoalsPerMatchChart, LeaderboardChart } from "@/components/site/charts";
import { FormBadges } from "@/components/site/match-card";
import { Card, EmptyState, PageHero, SectionHeader } from "@/components/ui/primitives";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = getDictionary(locale);
  return pageMetadata({ settings: await getSiteSettings(), locale, path: "/stats", title: dict.nav.stats });
}

/** Win / draw / loss split as a labelled segmented bar (status colors, never color alone). */
function ResultsSplit({ r, dict, locale }: { r: TeamRecord; dict: ReturnType<typeof getDictionary>; locale: Locale }) {
  if (!r.played) return null;
  const parts = [
    { k: "W", v: r.wins, l: dict.stats.wins, c: "#0aac23" },
    { k: "D", v: r.draws, l: dict.stats.draws, c: "#64748b" },
    { k: "L", v: r.losses, l: dict.stats.losses, c: "#dc3c3d" },
  ];
  return (
    <div>
      <div className="flex h-4 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={parts.map((p) => `${p.l} ${p.v}`).join(", ")}>
        {parts.filter((p) => p.v > 0).map((p) => (
          <div key={p.k} style={{ width: `${(p.v / r.played) * 100}%`, background: p.c }} />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-4 text-sm">
        {parts.map((p) => (
          <li key={p.k} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: p.c }} />
            {p.l}: <b className="tabular-nums">{formatNumber(p.v, locale)}</b>
            <span className="text-muted">({formatPercent(p.v / r.played, locale)})</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function StatsPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ season?: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const sp = await searchParams;
  const [seasons, current, { own, matches }, players] = await Promise.all([getSeasons(), getCurrentSeason(), getOwnMatchesForStats(), listPlayers()]);
  const season = seasons.find((s) => s.id === sp.season) ?? current;
  const totals = await getSeasonTotals(season?.id ?? null);

  if (!own) {
    return (
      <>
        <PageHero title={dict.nav.stats} />
        <div className="container-site py-12"><EmptyState title={dict.common.noData} /></div>
      </>
    );
  }

  const seasonMatches = matches.filter((m) => !season || m.competition?.season_id === season.id);
  const record = computeTeamRecord(own.id, seasonMatches);
  const byCompetition = recordsBy(own.id, seasonMatches, (m) => m.competition_id);
  const bySeason = recordsBy(own.id, matches, (m) => (m as (typeof matches)[number]).competition?.season?.id);
  const compNames = new Map(matches.map((m) => [m.competition_id, m.competition ? pick(m.competition, "name", locale) : ""]));
  const seasonNames = new Map(seasons.map((s) => [s.id, s.name]));

  const played = seasonMatches.filter((m) => m.status === "full_time" && m.home_score !== null);
  const goalsData = played.map((m) => {
    const home = m.home_team_id === own.id;
    return { label: formatShortDate(m.kickoff_at, locale), scored: (home ? m.home_score : m.away_score) ?? 0, conceded: (home ? m.away_score : m.home_score) ?? 0 };
  });

  const playerMap = new Map(players.map((p) => [p.id, p]));
  const rows = [...totals].filter(([id]) => playerMap.has(id)).map(([id, t]) => ({ player: playerMap.get(id)!, t }));
  const top = (key: keyof SeasonTotals, n = 8, filter?: (t: SeasonTotals) => boolean) =>
    rows
      .filter((r) => (filter ? filter(r.t) : true) && ((r.t[key] as number | null) ?? 0) > 0)
      .sort((a, b) => ((b.t[key] as number) ?? 0) - ((a.t[key] as number) ?? 0))
      .slice(0, n)
      .map((r) => ({ name: pick(r.player, "short_name", locale) || pick(r.player, "full_name", locale), value: Number(r.t[key]) || 0, slug: r.player.slug }));

  const leaderboards = [
    { title: dict.stats.topScorers, data: top("goals"), label: dict.stats.goals, chart: true },
    { title: dict.stats.topAssists, data: top("assists"), label: dict.stats.assists, chart: true },
    { title: dict.stats.mostAppearances, data: top("appearances", 6), label: dict.stats.appearances },
    { title: dict.stats.mostMinutes, data: top("minutes", 6), label: dict.stats.minutes },
    { title: dict.stats.mostCards, data: top("yellow_cards", 6), label: dict.stats.yellow },
    { title: dict.stats.bestRated, data: top("rating", 6, (t) => t.appearances >= 3), label: dict.stats.rating },
  ];

  const recordTable = (map: Map<string, TeamRecord>, names: Map<string | undefined | null, string>, heading: string) => (
    <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
      <table className="w-full min-w-[560px] text-sm">
        <thead>
          <tr className="border-b border-line text-xs text-muted">
            <th className="px-4 py-3 text-start">{heading}</th>
            <th>{dict.table.p}</th><th>{dict.table.w}</th><th>{dict.table.d}</th><th>{dict.table.l}</th>
            <th>{dict.table.gf}</th><th>{dict.table.ga}</th><th>{dict.stats.winRate}</th>
          </tr>
        </thead>
        <tbody>
          {[...map].map(([k, r]) => (
            <tr key={k} className="border-b border-line/50 text-center tabular-nums last:border-0">
              <td className="px-4 py-2.5 text-start font-bold">{names.get(k) ?? "—"}</td>
              <td>{r.played}</td><td>{r.wins}</td><td>{r.draws}</td><td>{r.losses}</td>
              <td>{r.goalsFor}</td><td>{r.goalsAgainst}</td><td>{formatPercent(r.winRate, locale)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <>
      <PageHero title={dict.nav.stats} subtitle={pick(own, "name", locale)}>
        {!STATIC_PREVIEW && <form method="get" className="mt-5 flex gap-2">
          <label htmlFor="season" className="sr-only">{dict.common.season}</label>
          <select id="season" name="season" defaultValue={season?.id} className="rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-sm">
            {seasons.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <button type="submit" className="rounded-xl bg-brand px-4 text-sm font-bold">{dict.common.filter}</button>
        </form>}
      </PageHero>

      <div className="container-site space-y-14 py-12">
        <section>
          <SectionHeader title={dict.stats.teamTitle} eyebrow={season?.name} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {[
              { l: dict.stats.played, v: formatNumber(record.played, locale) },
              { l: dict.stats.winRate, v: formatPercent(record.winRate, locale) },
              { l: dict.stats.avgGoalsFor, v: formatNumber(record.avgGoalsFor, locale, { maximumFractionDigits: 2 }) },
              { l: dict.stats.avgGoalsAgainst, v: formatNumber(record.avgGoalsAgainst, locale, { maximumFractionDigits: 2 }) },
              { l: dict.stats.bestWinStreak, v: formatNumber(record.bestWinStreak, locale) },
              { l: dict.stats.cleanSheets, v: formatNumber(record.cleanSheets, locale) },
            ].map((s) => (
              <Card key={s.l} className="p-5">
                <p className="text-3xl font-black tabular-nums">{s.v}</p>
                <p className="mt-1 text-xs font-bold text-muted">{s.l}</p>
              </Card>
            ))}
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <Card className="p-5 lg:col-span-2">
              <h3 className="mb-3 font-black">{dict.stats.goalsTrend}</h3>
              {goalsData.length ? (
                <GoalsPerMatchChart
                  data={goalsData}
                  rtl={locale === "ar"}
                  labels={{ scored: dict.stats.goalsFor, conceded: dict.stats.goalsAgainst, title: dict.match.fixtures, table: dict.common.viewAll }}
                />
              ) : (
                <EmptyState title={dict.home.noResults} />
              )}
            </Card>
            <Card className="space-y-6 p-5">
              <div>
                <h3 className="mb-3 font-black">{dict.stats.resultsSplit}</h3>
                <ResultsSplit r={record} dict={dict} locale={locale} />
              </div>
              {record.form.length > 0 && (
                <div>
                  <h3 className="mb-2 font-black">{dict.stats.form}</h3>
                  <FormBadges form={record.form} />
                </div>
              )}
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-muted">{dict.stats.goalsFor}</dt><dd className="text-2xl font-black">{record.goalsFor}</dd></div>
                <div><dt className="text-muted">{dict.stats.goalsAgainst}</dt><dd className="text-2xl font-black">{record.goalsAgainst}</dd></div>
              </dl>
            </Card>
          </div>
        </section>

        <section className="grid gap-8 lg:grid-cols-2">
          <div>
            <SectionHeader title={dict.stats.byCompetition} />
            {byCompetition.size ? recordTable(byCompetition, compNames, dict.common.competition) : <EmptyState title={dict.common.noData} />}
          </div>
          <div>
            <SectionHeader title={dict.stats.bySeason} />
            {bySeason.size ? recordTable(bySeason, seasonNames, dict.common.season) : <EmptyState title={dict.common.noData} />}
          </div>
        </section>

        <section>
          <SectionHeader title={dict.stats.playersTitle} eyebrow={season?.name} />
          <div className="grid gap-6 lg:grid-cols-2">
            {leaderboards.map((b) => (
              <Card key={b.title} className="p-5">
                <h3 className="mb-4 font-black">{b.title}</h3>
                {b.data.length === 0 ? (
                  <p className="text-sm text-muted">{dict.common.noData}</p>
                ) : b.chart ? (
                  <LeaderboardChart data={b.data} valueLabel={b.label} rtl={locale === "ar"} />
                ) : (
                  <ol className="space-y-1">
                    {b.data.map((d, i) => (
                      <li key={d.slug}>
                        <Link href={`/${locale}/team/players/${d.slug}`} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-white/5">
                          <span className="w-5 text-center text-sm font-black text-muted">{i + 1}</span>
                          <span className="flex-1 font-bold">{d.name}</span>
                          <span className="font-black tabular-nums">{formatNumber(d.value, locale, b.label === dict.stats.rating ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : undefined)}</span>
                          <span className="w-14 text-xs text-muted">{b.label}</span>
                        </Link>
                      </li>
                    ))}
                  </ol>
                )}
              </Card>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
