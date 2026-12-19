import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarClock, MapPin, Users } from "lucide-react";
import { getDictionary, isLocale, pick, type Locale } from "@/lib/i18n";
import { getSiteSettings } from "@/lib/settings";
import { getAcademy } from "@/lib/data/content";
import { searchNews } from "@/lib/data/news";
import { pageMetadata } from "@/lib/seo";
import { formatDate, formatTime } from "@/lib/format";
import { AcademyApplicationForm } from "@/components/site/forms";
import { NewsCard } from "@/components/site/news-card";
import { Badge, Card, EmptyState, PageHero, SectionHeader } from "@/components/ui/primitives";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = getDictionary(locale);
  return pageMetadata({ settings: await getSiteSettings(), locale, path: "/academy", title: dict.academy.title, description: dict.academy.subtitle });
}

export default async function AcademyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const [{ groups, programs, sessions }, news] = await Promise.all([getAcademy(), searchNews({ category: "academy", pageSize: 3 })]);

  // Sessions grouped by day
  const days = new Map<string, typeof sessions>();
  for (const s of sessions) {
    const key = formatDate(s.starts_at, locale, { weekday: "long", day: "numeric", month: "long", year: undefined });
    if (!days.has(key)) days.set(key, []);
    days.get(key)!.push(s);
  }

  return (
    <>
      <PageHero title={dict.academy.title} subtitle={dict.academy.subtitle} />
      <div className="container-site space-y-14 py-12">
        <section>
          <SectionHeader title={dict.academy.groups} />
          {groups.length === 0 ? (
            <EmptyState title={dict.common.noData} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {groups.map((g) => (
                <Card key={g.id} className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-xl font-black">{pick(g, "name", locale)}</h3>
                    {!g.accepting_applications && <Badge tone="warning">{dict.academy.closed}</Badge>}
                  </div>
                  {(g.birth_year_from || g.birth_year_to) && (
                    <p className="mt-1 text-sm text-accent">{dict.academy.birthYears} {g.birth_year_from}{g.birth_year_to && g.birth_year_to !== g.birth_year_from ? ` – ${g.birth_year_to}` : ""}</p>
                  )}
                  {pick(g, "description", locale) && <p className="mt-3 text-sm text-muted">{pick(g, "description", locale)}</p>}
                  <dl className="mt-4 space-y-2 text-sm">
                    {pick(g, "schedule", locale) && (
                      <div className="flex gap-2"><CalendarClock size={16} className="mt-0.5 shrink-0 text-brand" /><dd>{pick(g, "schedule", locale)}</dd></div>
                    )}
                    {g.coach && (
                      <div className="flex gap-2"><Users size={16} className="mt-0.5 shrink-0 text-brand" /><dd>{dict.academy.coach}: {pick(g.coach, "full_name", locale)}</dd></div>
                    )}
                  </dl>
                </Card>
              ))}
            </div>
          )}
        </section>

        <section>
          <SectionHeader title={dict.academy.schedule} />
          {days.size === 0 ? (
            <EmptyState title={dict.academy.noSessions} />
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              {[...days].map(([day, list]) => (
                <Card key={day} className="p-5">
                  <h3 className="mb-3 font-black text-accent">{day}</h3>
                  <ul className="space-y-3">
                    {list.map((s) => (
                      <li key={s.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface-2 p-3 text-sm">
                        <span className="rounded-lg bg-brand px-2 py-1 text-xs font-black tabular-nums" dir="ltr">{formatTime(s.starts_at, locale)} – {formatTime(s.ends_at, locale)}</span>
                        <span className="flex-1 font-bold">{pick(s, "title", locale)}</span>
                        <Badge>{dict.academy.sessionTypes[s.session_type as keyof typeof dict.academy.sessionTypes]}</Badge>
                        <span className="w-full text-xs text-muted">
                          {s.group ? pick(s.group, "name", locale) : dict.academy.firstTeam}
                          {s.location && <><MapPin size={12} className="ms-3 me-1 inline" />{s.location}</>}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Card>
              ))}
            </div>
          )}
        </section>

        {programs.length > 0 && (
          <section>
            <SectionHeader title={dict.academy.programs} />
            <div className="grid gap-4 md:grid-cols-3">
              {programs.map((p) => (
                <Card key={p.id} className="p-5">
                  <Badge tone="accent">{dict.academy.phases[p.phase as keyof typeof dict.academy.phases]}</Badge>
                  <h3 className="mt-3 text-lg font-black">{pick(p, "title", locale)}</h3>
                  {pick(p, "description", locale) && <p className="mt-2 text-sm text-muted">{pick(p, "description", locale)}</p>}
                  {p.starts_on && <p className="mt-3 text-xs text-muted">{formatDate(p.starts_on, locale)}{p.ends_on && ` – ${formatDate(p.ends_on, locale)}`}</p>}
                </Card>
              ))}
            </div>
          </section>
        )}

        {news.items.length > 0 && (
          <section>
            <SectionHeader title={dict.academy.news} />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {news.items.map((n) => <NewsCard key={n.id} news={n} locale={locale} />)}
            </div>
          </section>
        )}

        <section id="apply" className="scroll-mt-24">
          <SectionHeader title={dict.academy.apply} />
          <Card className="max-w-3xl p-6">
            <p className="mb-6 text-muted">{dict.academy.applyText}</p>
            <AcademyApplicationForm dict={dict} groups={groups.map((g) => ({ id: g.id, name: pick(g, "name", locale), open: g.accepting_applications }))} />
          </Card>
        </section>
      </div>
    </>
  );
}
