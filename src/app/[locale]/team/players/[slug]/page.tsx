import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary, isLocale, pick, dirOf, type Locale } from "@/lib/i18n";
import { getSiteSettings } from "@/lib/settings";
import { getPlayerBySlug, getPlayerCompetitionStats, getPlayerMatchLog } from "@/lib/data/people";
import { getCurrentSeason } from "@/lib/data/competitions";
import { listMedia } from "@/lib/data/content";
import { absoluteUrl, jsonLd, pageMetadata } from "@/lib/seo";
import { ageFrom, formatDate, formatNumber, stripHtml } from "@/lib/format";
import { toGalleryItem } from "@/lib/media";
import { AppImage } from "@/components/ui/app-image";
import { TeamCrest } from "@/components/ui/team-crest";
import { Card, EmptyState, SectionHeader } from "@/components/ui/primitives";
import { MediaGallery } from "@/components/site/media-gallery";
import { cn } from "@/lib/utils";

export const revalidate = 60;
export function generateStaticParams() {
  return [];
}

type Params = Promise<{ locale: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const p = await getPlayerBySlug(slug);
  if (!p) return {};
  return pageMetadata({
    settings: await getSiteSettings(),
    locale,
    path: `/team/players/${p.slug}`,
    title: pick(p, "full_name", locale),
    description: stripHtml(pick(p, "bio", locale), 160),
    image: p.photo_url,
    type: "profile",
  });
}

export default async function PlayerPage({ params }: { params: Params }) {
  const { locale: raw, slug } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const player = await getPlayerBySlug(slug);
  if (!player) notFound();

  const [compStats, log, season, media] = await Promise.all([
    getPlayerCompetitionStats(player.id),
    getPlayerMatchLog(player.id),
    getCurrentSeason(),
    listMedia({ playerId: player.id, pageSize: 12 }),
  ]);
  const gallery = media.items;

  const seasonRows = compStats.filter((r) => r.season_id === season?.id);
  const sum = (k: "appearances" | "starts" | "minutes" | "goals" | "assists" | "yellow_cards" | "red_cards") => seasonRows.reduce((s, r) => s + (r[k] ?? 0), 0);
  const ratings = seasonRows.filter((r) => r.avg_rating !== null);
  const rating = ratings.length ? ratings.reduce((s, r) => s + Number(r.avg_rating) * (r.appearances ?? 1), 0) / ratings.reduce((s, r) => s + (r.appearances ?? 1), 0) : null;
  const name = pick(player, "full_name", locale);
  const age = ageFrom(player.birth_date);

  const personLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name,
    image: player.photo_url ? absoluteUrl(player.photo_url) : undefined,
    birthDate: player.birth_date ?? undefined,
    nationality: player.nationality ?? undefined,
    height: player.height_cm ? `${player.height_cm} cm` : undefined,
    jobTitle: dict.team.position[player.position],
  };

  const facts = [
    { l: dict.team.shirt, v: player.shirt_number ? String(player.shirt_number) : null },
    { l: dict.team.position[player.position], v: player.detailed_position },
    { l: dict.team.birthDate, v: player.birth_date ? `${formatDate(player.birth_date, locale)}${age !== null ? ` (${age} ${dict.common.years})` : ""}` : null },
    { l: dict.team.nationality, v: player.nationality },
    { l: dict.team.height, v: player.height_cm ? `${player.height_cm} ${dict.common.cm}` : null },
    { l: dict.team.weight, v: player.weight_kg ? `${player.weight_kg} ${dict.common.kg}` : null },
    { l: dict.team.foot, v: player.preferred_foot ? dict.team.feet[player.preferred_foot as "left" | "right" | "both"] : null },
    { l: dict.team.joined, v: player.joined_at ? formatDate(player.joined_at, locale) : null },
  ].filter((f) => f.v);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(personLd)} />
      <section className="relative overflow-hidden border-b border-line bg-broadcast">
        <span aria-hidden className="pointer-events-none absolute -bottom-10 end-0 text-[16rem] leading-none font-black text-white/[0.04] select-none sm:text-[22rem]">
          {player.shirt_number}
        </span>
        <div className="container-site relative grid items-end gap-8 pt-10 md:grid-cols-[minmax(0,380px)_1fr]">
          <div className="relative mx-auto aspect-[4/5] w-full max-w-sm overflow-hidden rounded-t-3xl">
            {player.photo_url && <AppImage src={player.photo_url} alt={name} fill priority sizes="380px" className="object-cover object-top" />}
          </div>
          <div className="pb-10">
            <p className="text-6xl font-black text-brand tabular-nums">{player.shirt_number ?? ""}</p>
            <h1 className="mt-2 text-4xl font-black sm:text-5xl">{name}</h1>
            <p className="mt-2 flex items-center gap-3 text-lg text-muted">
              {dict.team.position[player.position]}
              {player.status !== "active" && (
                <span className={cn("rounded-md px-2 py-0.5 text-xs font-black", player.status === "injured" ? "bg-danger text-white" : "bg-warning text-black")}>
                  {dict.team.status[player.status]}
                </span>
              )}
            </p>
            <dl className="mt-8 grid grid-cols-3 gap-3 sm:grid-cols-6">
              {[
                { l: dict.stats.appearances, v: sum("appearances") },
                { l: dict.stats.minutes, v: sum("minutes") },
                { l: dict.stats.goals, v: sum("goals") },
                { l: dict.stats.assists, v: sum("assists") },
                { l: dict.stats.yellow, v: sum("yellow_cards") },
                { l: dict.stats.rating, v: rating !== null ? rating.toFixed(1) : "—" },
              ].map((s) => (
                <div key={s.l} className="rounded-2xl border border-line bg-black/30 p-3 text-center">
                  <dd className="text-2xl font-black tabular-nums">{typeof s.v === "number" ? formatNumber(s.v, locale) : s.v}</dd>
                  <dt className="text-[11px] font-bold text-muted">{s.l}</dt>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-xs text-muted">{dict.team.seasonStats}{season ? ` · ${season.name}` : ""}</p>
          </div>
        </div>
      </section>

      <div className="container-site grid gap-10 py-12 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-6">
          <Card className="p-5">
            <h2 className="mb-4 font-black">{dict.team.profile}</h2>
            <dl className="space-y-3 text-sm">
              {facts.map((f, i) => (
                <div key={i} className="flex justify-between gap-3 border-b border-line/50 pb-2 last:border-0">
                  <dt className="text-muted">{f.l}</dt>
                  <dd className="text-end font-bold">{f.v}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </aside>

        <div className="space-y-12">
          {pick(player, "bio", locale) && (
            <section>
              <SectionHeader title={dict.team.bio} />
              <p className="leading-loose whitespace-pre-line text-fg/90">{pick(player, "bio", locale)}</p>
            </section>
          )}

          <section>
            <SectionHeader title={dict.team.careerStats} />
            {compStats.length === 0 ? (
              <EmptyState title={dict.common.noData} />
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
                <table className="w-full min-w-[560px] text-sm">
                  <thead>
                    <tr className="border-b border-line text-xs text-muted">
                      <th className="px-4 py-3 text-start">{dict.common.competition}</th>
                      <th className="px-2 py-3">{dict.stats.appearances}</th>
                      <th className="px-2 py-3">{dict.stats.starts}</th>
                      <th className="px-2 py-3">{dict.stats.minutes}</th>
                      <th className="px-2 py-3">{dict.stats.goals}</th>
                      <th className="px-2 py-3">{dict.stats.assists}</th>
                      <th className="px-2 py-3">{dict.stats.yellow}</th>
                      <th className="px-2 py-3">{dict.stats.red}</th>
                      <th className="px-2 py-3">{dict.stats.rating}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {compStats.map((r) => (
                      <tr key={r.competition_id} className="border-b border-line/50 text-center tabular-nums last:border-0">
                        <td className="px-4 py-2.5 text-start font-bold">
                          {r.competition ? pick(r.competition, "name", locale) : "—"}
                          <span className="block text-xs font-normal text-muted">{r.competition?.season?.name}</span>
                        </td>
                        <td>{r.appearances}</td>
                        <td>{r.starts}</td>
                        <td>{r.minutes}</td>
                        <td className="font-black">{r.goals}</td>
                        <td>{r.assists}</td>
                        <td>{r.yellow_cards}</td>
                        <td>{r.red_cards}</td>
                        <td>{r.avg_rating !== null ? Number(r.avg_rating).toFixed(1) : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section>
            <SectionHeader title={dict.team.matchLog} />
            {log.length === 0 ? (
              <EmptyState title={dict.common.noData} />
            ) : (
              <ul className="space-y-2">
                {log.map((l) => (
                  <li key={l.match.id}>
                    <Link href={`/${locale}/matches/${l.match.slug}`} className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm hover:border-white/20">
                      <span className="w-24 text-xs text-muted">{formatDate(l.match.kickoff_at, locale, { year: "2-digit", month: "short" })}</span>
                      <span className="flex flex-1 items-center gap-2 font-bold">
                        <TeamCrest name={pick(l.match.home, "name", locale)} logoUrl={l.match.home?.logo_url} shortName={l.match.home?.short_name} size={22} />
                        <span dir="ltr" className="tabular-nums">{l.match.home_score ?? "-"} - {l.match.away_score ?? "-"}</span>
                        <TeamCrest name={pick(l.match.away, "name", locale)} logoUrl={l.match.away?.logo_url} shortName={l.match.away?.short_name} size={22} />
                        <span className="truncate text-xs font-normal text-muted">{pick(l.match.competition, "name", locale)}</span>
                      </span>
                      <span className="flex gap-3 text-xs tabular-nums">
                        <span>{l.minutes_played ?? 0}&apos;</span>
                        {l.goals > 0 && <span className="font-black text-green-400">⚽ {l.goals}</span>}
                        {l.assists > 0 && <span className="font-black text-sky-300">A {l.assists}</span>}
                        {l.yellow > 0 && <span className="inline-block h-3.5 w-2.5 rounded-sm bg-yellow-400" aria-label={dict.stats.yellow} />}
                        {l.red > 0 && <span className="inline-block h-3.5 w-2.5 rounded-sm bg-red-500" aria-label={dict.stats.red} />}
                        {l.rating !== null && <span className="rounded bg-surface-3 px-1.5 font-black">{Number(l.rating).toFixed(1)}</span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {gallery.length > 0 && (
            <section>
              <SectionHeader title={dict.team.gallery} />
              <MediaGallery
                items={gallery.map((m) => toGalleryItem(m, locale))}
                dir={dirOf(locale)}
                labels={{ close: dict.nav.close, previous: dict.common.previous, next: dict.common.next, play: dict.media.play, openOriginal: dict.media.openOriginal }}
              />
            </section>
          )}
        </div>
      </div>
    </>
  );
}
