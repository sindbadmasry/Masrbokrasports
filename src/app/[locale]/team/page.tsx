import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary, isLocale, pick, type Locale } from "@/lib/i18n";
import { getSiteSettings } from "@/lib/settings";
import { getSeasonTotals, listPlayers, listStaff } from "@/lib/data/people";
import { getCurrentSeason } from "@/lib/data/competitions";
import { pageMetadata } from "@/lib/seo";
import { PlayerCard } from "@/components/site/player-card";
import { AppImage } from "@/components/ui/app-image";
import { EmptyState, PageHero, SectionHeader } from "@/components/ui/primitives";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = getDictionary(locale);
  return pageMetadata({ settings: await getSiteSettings(), locale, path: "/team", title: dict.team.title, description: dict.team.subtitle });
}

export default async function TeamPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const season = await getCurrentSeason();
  const [players, staff, totals] = await Promise.all([listPlayers(), listStaff(), getSeasonTotals(season?.id ?? null)]);

  return (
    <>
      <PageHero title={dict.team.title} subtitle={dict.team.subtitle} />
      <div className="container-site space-y-14 py-12">
        {players.length === 0 && <EmptyState title={dict.team.noPlayers} />}
        {(["GK", "DF", "MF", "FW"] as const).map((pos) => {
          const list = players.filter((p) => p.position === pos);
          if (!list.length) return null;
          return (
            <section key={pos} aria-labelledby={`pos-${pos}`}>
              <SectionHeader title={dict.team.positions[pos]} />
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {list.map((p) => {
                  const t = totals.get(p.id);
                  return (
                    <PlayerCard
                      key={p.id}
                      player={p}
                      locale={locale}
                      dict={dict}
                      stats={[
                        { label: dict.stats.appearances, value: t?.appearances ?? 0 },
                        { label: pos === "GK" ? dict.stats.minutes : dict.stats.goals, value: pos === "GK" ? t?.minutes ?? 0 : t?.goals ?? 0 },
                        { label: dict.stats.assists, value: t?.assists ?? 0 },
                      ]}
                    />
                  );
                })}
              </div>
            </section>
          );
        })}

        <section aria-labelledby="staff">
          <SectionHeader title={dict.team.staff} />
          {staff.length === 0 ? (
            <EmptyState title={dict.team.noStaff} />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {staff.map((s) => (
                <Link key={s.id} href={`/${locale}/team/staff/${s.slug}`} className="group overflow-hidden rounded-2xl border border-line bg-surface transition hover:border-brand/60">
                  <div className="relative aspect-square overflow-hidden bg-surface-2">
                    {s.photo_url && <AppImage src={s.photo_url} alt={pick(s, "full_name", locale)} fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover object-top transition group-hover:scale-105" />}
                  </div>
                  <div className="p-4">
                    <p className="text-xs font-bold text-accent">{pick(s, "title", locale) || dict.team.staffRoles[s.role]}</p>
                    <h3 className="mt-1 font-black group-hover:text-accent">{pick(s, "full_name", locale)}</h3>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
