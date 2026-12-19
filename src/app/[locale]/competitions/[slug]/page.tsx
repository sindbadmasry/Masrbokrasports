import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary, isLocale, pick, type Locale } from "@/lib/i18n";
import { getSiteSettings } from "@/lib/settings";
import { getCompetitionBySlug, getStandings, getTopScorers } from "@/lib/data/competitions";
import { getOwnTeam, listMatches } from "@/lib/data/matches";
import { getPlayersByIds } from "@/lib/data/people";
import { pageMetadata } from "@/lib/seo";
import { StandingsTable } from "@/components/site/standings-table";
import { MatchRow } from "@/components/site/match-card";
import { Badge, Card, EmptyState, PageHero, SectionHeader } from "@/components/ui/primitives";

export const revalidate = 60;
export function generateStaticParams() {
  return [];
}

type Params = Promise<{ locale: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const c = await getCompetitionBySlug(slug);
  if (!c) return {};
  return pageMetadata({ settings: await getSiteSettings(), locale, path: `/competitions/${c.slug}`, title: `${pick(c, "name", locale)} ${c.season?.name ?? ""}`, description: pick(c, "description", locale) });
}

const TIEBREAK_LABELS = {
  ar: { goal_difference: "فارق الأهداف", goals_for: "الأهداف المسجلة", goals_against: "الأهداف المستقبلة (الأقل)", head_to_head: "المواجهات المباشرة", wins: "عدد الانتصارات", away_goals: "الأهداف خارج الأرض", fair_play: "اللعب النظيف" },
  en: { goal_difference: "Goal difference", goals_for: "Goals scored", goals_against: "Goals conceded (fewer)", head_to_head: "Head-to-head", wins: "Wins", away_goals: "Away goals", fair_play: "Fair play" },
} as const;

export default async function CompetitionPage({ params }: { params: Params }) {
  const { locale: raw, slug } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const comp = await getCompetitionBySlug(slug);
  if (!comp) notFound();

  const [standings, scorers, matches, own] = await Promise.all([
    comp.show_standings ? getStandings(comp.id) : Promise.resolve([]),
    getTopScorers(comp.id, 10),
    listMatches({ competitionId: comp.id, ownOnly: false, view: "all" }),
    getOwnTeam(),
  ]);
  const players = await getPlayersByIds(scorers.map((s) => s.player_id!).filter(Boolean));
  const byId = new Map(players.map((p) => [p.id, p]));

  const rounds = new Map<string, typeof matches>();
  for (const m of matches) {
    const key = m.round ?? "-";
    if (!rounds.has(key)) rounds.set(key, []);
    rounds.get(key)!.push(m);
  }
  const roundKeys = [...rounds.keys()].sort((a, b) => (Number(a) || 0) - (Number(b) || 0));

  return (
    <>
      <PageHero title={pick(comp, "name", locale)} subtitle={pick(comp, "description", locale) || undefined}>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="brand">{dict.competitions.types[comp.type]}</Badge>
          {comp.season && <Badge>{dict.common.season} {comp.season.name}</Badge>}
          {comp.rounds_count && <Badge>{dict.competitions.rounds}: {comp.rounds_count}</Badge>}
        </div>
      </PageHero>
      <div className="container-site grid gap-10 py-12 xl:grid-cols-[1fr_360px]">
        <div className="space-y-12">
          {comp.show_standings && (
            <section>
              <SectionHeader title={dict.competitions.standings} />
              {standings.length ? <StandingsTable rows={standings} locale={locale} dict={dict} /> : <EmptyState title={dict.competitions.noStandings} />}
              <p className="mt-3 text-xs text-muted">
                {dict.competitions.tiebreakers}: {comp.tiebreakers.map((t) => TIEBREAK_LABELS[locale][t as keyof (typeof TIEBREAK_LABELS)["ar"]] ?? t).join(" ← ")}
              </p>
            </section>
          )}
          <section>
            <SectionHeader title={dict.competitions.fixtures} />
            {matches.length === 0 ? (
              <EmptyState title={dict.home.noUpcoming} />
            ) : (
              <div className="space-y-8">
                {roundKeys.map((r) => (
                  <div key={r}>
                    {r !== "-" && <h3 className="mb-3 font-black text-accent">{/^\d+$/.test(r) ? `${dict.match.round} ${r}` : r}</h3>}
                    <div className="grid gap-3 md:grid-cols-2">
                      {rounds.get(r)!.map((m) => (
                        <MatchRow key={m.id} match={m} locale={locale} dict={dict} ownTeamId={own?.id} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
        <aside>
          <SectionHeader title={dict.competitions.topScorers} />
          <Card className="divide-y divide-line">
            {scorers.length === 0 && <p className="p-5 text-sm text-muted">{dict.common.noData}</p>}
            {scorers.map((s, i) => {
              const p = byId.get(s.player_id!);
              if (!p) return null;
              return (
                <Link key={s.player_id} href={`/${locale}/team/players/${p.slug}`} className="flex items-center gap-3 p-4 hover:bg-white/5">
                  <span className="w-6 text-center font-black text-muted">{i + 1}</span>
                  <span className="flex-1 font-bold">{pick(p, "full_name", locale)}</span>
                  <span className="text-xs text-muted">{s.assists} {dict.stats.assists}</span>
                  <span className="grid h-9 min-w-9 place-items-center rounded-lg bg-brand font-black">{s.goals}</span>
                </Link>
              );
            })}
          </Card>
        </aside>
      </div>
    </>
  );
}
