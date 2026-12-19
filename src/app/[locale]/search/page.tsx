import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Search } from "lucide-react";
import { getDictionary, isLocale, pick, type Locale } from "@/lib/i18n";
import { searchNews } from "@/lib/data/news";
import { getPublicClient } from "@/lib/supabase/public";
import { MATCH_LIST_SELECT, getOwnTeam, type MatchListItem } from "@/lib/data/matches";
import { NewsCard } from "@/components/site/news-card";
import { MatchRow } from "@/components/site/match-card";
import { EmptyState, PageHero, SectionHeader } from "@/components/ui/primitives";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).search.title, robots: { index: false } };
}

export default async function SearchPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);
  const valid = q.length >= 2;
  const term = q.replace(/[%_,()]/g, " ");

  const supabase = getPublicClient();
  const [news, players, teams, own] = valid
    ? await Promise.all([
        searchNews({ q, pageSize: 9 }),
        supabase
          .from("players")
          .select("id, slug, full_name_ar, full_name_en, shirt_number, position")
          .is("deleted_at", null)
          .or(`full_name_ar.ilike.%${term}%,full_name_en.ilike.%${term}%,short_name_ar.ilike.%${term}%,short_name_en.ilike.%${term}%`)
          .limit(10),
        supabase.from("teams").select("id").is("deleted_at", null).or(`name_ar.ilike.%${term}%,name_en.ilike.%${term}%`).limit(10),
        getOwnTeam(),
      ])
    : [null, null, null, null];

  const teamIds = (teams?.data ?? []).map((t) => t.id).filter((id) => id !== own?.id);
  const { data: matchData } = teamIds.length
    ? await supabase
        .from("matches")
        .select(MATCH_LIST_SELECT)
        .is("deleted_at", null)
        .or(`home_team_id.in.(${teamIds.join(",")}),away_team_id.in.(${teamIds.join(",")})`)
        .order("kickoff_at", { ascending: false })
        .limit(6)
    : { data: [] };
  const matches = (matchData ?? []) as MatchListItem[];
  const nothing = valid && !news?.items.length && !players?.data?.length && !matches.length;

  return (
    <>
      <PageHero title={dict.search.title}>
        <form method="get" role="search" className="mt-6 flex max-w-2xl gap-2">
          <label htmlFor="q" className="sr-only">{dict.search.placeholder}</label>
          <input id="q" name="q" defaultValue={q} autoFocus placeholder={dict.search.placeholder} className="flex-1 rounded-xl border border-line bg-surface-2 px-4 py-3 focus:border-brand focus:outline-none" />
          <button type="submit" className="grid w-12 place-items-center rounded-xl bg-brand" aria-label={dict.nav.search}><Search size={20} /></button>
        </form>
        {valid && <p className="mt-3 text-sm text-muted">{dict.search.results} «{q}»</p>}
      </PageHero>
      <div className="container-site space-y-12 py-10">
        {!valid && <EmptyState title={dict.search.minChars} />}
        {nothing && <EmptyState title={dict.search.none} />}
        {!!players?.data?.length && (
          <section>
            <SectionHeader title={dict.team.players} />
            <ul className="flex flex-wrap gap-2">
              {players.data.map((p) => (
                <li key={p.id}>
                  <Link href={`/${locale}/team/players/${p.slug}`} className="flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 font-bold hover:border-brand">
                    <span className="text-brand tabular-nums">{p.shirt_number}</span> {pick(p, "full_name", locale)}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {!!news?.items.length && (
          <section>
            <SectionHeader title={dict.news.title} action={<Link href={`/${locale}/news?q=${encodeURIComponent(q)}`} className="text-sm font-bold text-accent">{dict.common.viewAll}</Link>} />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {news.items.map((n) => <NewsCard key={n.id} news={n} locale={locale} />)}
            </div>
          </section>
        )}
        {matches.length > 0 && (
          <section>
            <SectionHeader title={dict.nav.matches} />
            <div className="grid gap-3 md:grid-cols-2">
              {matches.map((m) => <MatchRow key={m.id} match={m} locale={locale} dict={dict} ownTeamId={own?.id} />)}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
