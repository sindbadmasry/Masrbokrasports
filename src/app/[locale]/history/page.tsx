import { STATIC_PREVIEW } from "@/lib/static-preview";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Trophy } from "lucide-react";
import { getDictionary, isLocale, pick, type Locale } from "@/lib/i18n";
import { getSiteSettings } from "@/lib/settings";
import { getHistory } from "@/lib/data/content";
import { getSeasons } from "@/lib/data/competitions";
import { pageMetadata } from "@/lib/seo";
import { AppImage } from "@/components/ui/app-image";
import { ButtonLink, Card, EmptyState, PageHero, SectionHeader } from "@/components/ui/primitives";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = getDictionary(locale);
  return pageMetadata({ settings: await getSiteSettings(), locale, path: "/history", title: dict.history.title, description: dict.history.subtitle });
}

export default async function HistoryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const [{ milestones, trophies, legends }, settings, seasons] = await Promise.all([getHistory(), getSiteSettings(), getSeasons()]);
  const totalTitles = trophies.reduce((s, t) => s + Math.max(1, t.seasons.length), 0);
  const empty = !milestones.length && !trophies.length && !legends.length;

  return (
    <>
      <PageHero title={dict.history.title} subtitle={dict.history.subtitle}>
        <div className="mt-6 flex flex-wrap gap-3">
          {settings.identity.founded_year && (
            <span className="rounded-2xl border border-line bg-black/30 px-5 py-3"><span className="block text-xs text-muted">{dict.history.founded}</span><b className="text-2xl">{settings.identity.founded_year}</b></span>
          )}
          {totalTitles > 0 && (
            <span className="rounded-2xl border border-line bg-black/30 px-5 py-3"><span className="block text-xs text-muted">{dict.history.trophies}</span><b className="text-2xl text-accent">{totalTitles}</b></span>
          )}
        </div>
      </PageHero>
      <div className="container-site space-y-16 py-12">
        {empty && <EmptyState title={dict.history.empty} />}

        {milestones.length > 0 && (
          <section>
            <SectionHeader title={dict.history.timeline} />
            <ol className="relative space-y-10 before:absolute before:inset-y-0 before:start-4 before:w-0.5 before:bg-gradient-to-b before:from-brand before:to-accent md:before:start-1/2">
              {milestones.map((m, i) => (
                <li key={m.id} className="relative ps-12 md:grid md:grid-cols-2 md:gap-12 md:ps-0">
                  <span className="absolute start-4 top-2 z-10 h-4 w-4 -translate-x-1/2 rounded-full border-4 border-bg bg-brand md:start-1/2 rtl:translate-x-1/2" />
                  <div className={i % 2 ? "md:col-start-2" : "md:text-end"}>
                    <p className="text-3xl font-black text-accent">{m.year}</p>
                    <h3 className="mt-1 text-xl font-black">{pick(m, "title", locale)}</h3>
                    {pick(m, "description", locale) && <p className="mt-2 text-muted">{pick(m, "description", locale)}</p>}
                    {m.image_url && (
                      <div className="relative mt-4 aspect-video overflow-hidden rounded-2xl border border-line">
                        <AppImage src={m.image_url} alt={pick(m, "title", locale)} fill sizes="(min-width: 768px) 40vw, 90vw" className="object-cover" />
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}

        {trophies.length > 0 && (
          <section>
            <SectionHeader title={dict.history.trophies} />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {trophies.map((t) => (
                <Card key={t.id} className="relative overflow-hidden p-6 text-center">
                  <div aria-hidden className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-accent/20 to-transparent" />
                  <div className="relative mx-auto grid h-24 w-24 place-items-center">
                    {t.image_url ? <AppImage src={t.image_url} alt="" width={96} height={96} className="h-24 w-24 object-contain" /> : <Trophy size={56} className="text-accent" />}
                  </div>
                  <p className="relative mt-3 text-4xl font-black text-accent">{Math.max(1, t.seasons.length)}</p>
                  <h3 className="relative mt-1 font-black">{pick(t, "title", locale)}</h3>
                  {t.seasons.length > 0 && <p className="relative mt-2 text-xs text-muted" dir="ltr">{t.seasons.join(" · ")}</p>}
                </Card>
              ))}
            </div>
          </section>
        )}

        {legends.length > 0 && (
          <section>
            <SectionHeader title={dict.history.legends} />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {legends.map((l) => (
                <Card key={l.id} className="overflow-hidden">
                  <div className="relative aspect-square bg-surface-2">
                    {l.photo_url && <AppImage src={l.photo_url} alt={pick(l, "name", locale)} fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover object-top" />}
                  </div>
                  <div className="p-4">
                    <p className="text-xs font-bold text-accent">{pick(l, "role", locale)} {l.era && `· ${l.era}`}</p>
                    <h3 className="mt-1 text-lg font-black">{pick(l, "name", locale)}</h3>
                    {pick(l, "bio", locale) && <p className="mt-2 text-sm text-muted">{pick(l, "bio", locale)}</p>}
                  </div>
                </Card>
              ))}
            </div>
          </section>
        )}

        {seasons.length > 0 && !STATIC_PREVIEW && (
          <section>
            <SectionHeader title={dict.history.seasons} />
            <div className="flex flex-wrap gap-3">
              {seasons.map((s) => (
                <ButtonLink key={s.id} href={`/${locale}/stats?season=${s.id}`} variant="outline">{s.name}</ButtonLink>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
