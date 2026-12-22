import { STATIC_PREVIEW, listPageSize } from "@/lib/static-preview";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Search } from "lucide-react";
import { getDictionary, isLocale, pick, type Locale } from "@/lib/i18n";
import { getSiteSettings } from "@/lib/settings";
import { getNewsArchiveMonths, getNewsCategories, getNewsTags, searchNews } from "@/lib/data/news";
import { pageMetadata } from "@/lib/seo";
import { formatDate } from "@/lib/format";
import { NewsCard } from "@/components/site/news-card";
import { Pagination } from "@/components/site/pagination";
import { EmptyState, PageHero } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

type SP = Promise<{ page?: string; category?: string; tag?: string; q?: string; month?: string }>;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = getDictionary(locale);
  return pageMetadata({ settings: await getSiteSettings(), locale, path: "/news", title: dict.news.title, description: dict.news.subtitle });
}

export default async function NewsPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: SP }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);

  const [result, categories, tags, months] = await Promise.all([
    searchNews({ page, category: sp.category, tag: sp.tag, q: sp.q, month: sp.month, pageSize: listPageSize(12) }),
    getNewsCategories(),
    getNewsTags(),
    getNewsArchiveMonths(),
  ]);

  const qs = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { category: sp.category, tag: sp.tag, q: sp.q, month: sp.month, ...over };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return `/${locale}/news${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <PageHero title={dict.news.title} subtitle={dict.news.subtitle}>
        {!STATIC_PREVIEW && <form action={`/${locale}/news`} method="get" role="search" className="mt-6 flex max-w-xl gap-2">
          {sp.category && <input type="hidden" name="category" value={sp.category} />}
          <label htmlFor="news-q" className="sr-only">{dict.news.searchPlaceholder}</label>
          <input
            id="news-q"
            name="q"
            defaultValue={sp.q}
            placeholder={dict.news.searchPlaceholder}
            className="flex-1 rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm focus:border-brand focus:outline-none"
          />
          <button type="submit" className="grid w-12 place-items-center rounded-xl bg-brand" aria-label={dict.nav.search}>
            <Search size={20} />
          </button>
        </form>}
      </PageHero>

      <div className={cn("container-site grid gap-10 py-10", !STATIC_PREVIEW && "lg:grid-cols-[1fr_280px]")}>
        <div>
          {!STATIC_PREVIEW && <nav aria-label={dict.news.categories} className="scrollbar-none mb-8 flex gap-2 overflow-x-auto pb-1">
            <Link href={qs({ category: undefined, page: undefined })} className={cn("shrink-0 rounded-full border px-4 py-2 text-sm font-bold", !sp.category ? "border-brand bg-brand text-white" : "border-line hover:border-white/30")}>
              {dict.common.all}
            </Link>
            {categories.map((c) => (
              <Link
                key={c.id}
                href={qs({ category: c.slug, page: undefined })}
                className={cn("shrink-0 rounded-full border px-4 py-2 text-sm font-bold", sp.category === c.slug ? "border-brand bg-brand text-white" : "border-line hover:border-white/30")}
              >
                {pick(c, "name", locale)}
              </Link>
            ))}
          </nav>}

          {result.items.length === 0 ? (
            <EmptyState title={dict.news.empty} />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {result.items.map((n) => (
                <NewsCard key={n.id} news={n} locale={locale} breakingLabel={dict.home.breaking} />
              ))}
            </div>
          )}
          <Pagination
            page={result.page}
            total={result.total}
            pageSize={result.pageSize}
            hrefFor={(p) => qs({ page: p > 1 ? String(p) : undefined })}
            labels={{ previous: dict.common.previous, next: dict.common.next, page: dict.common.page }}
          />
        </div>

        {!STATIC_PREVIEW && <aside className="space-y-8">
          {tags.length > 0 && (
            <section>
              <h2 className="mb-3 font-black">{dict.news.tags}</h2>
              <ul className="flex flex-wrap gap-2">
                {tags.map((t) => (
                  <li key={t.id}>
                    <Link href={qs({ tag: sp.tag === t.slug ? undefined : t.slug, page: undefined })} className={cn("inline-block rounded-lg border px-3 py-1.5 text-xs font-bold", sp.tag === t.slug ? "border-accent text-accent" : "border-line hover:border-white/30")}>
                      #{pick(t, "name", locale)}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {months.length > 0 && (
            <section>
              <h2 className="mb-3 font-black">{dict.news.archive}</h2>
              <ul className="space-y-1 text-sm">
                <li>
                  <Link href={qs({ month: undefined, page: undefined })} className={cn("flex justify-between rounded-lg px-3 py-2 hover:bg-white/5", !sp.month && "bg-white/5 font-bold")}>
                    {dict.news.allMonths}
                  </Link>
                </li>
                {months.map((m) => (
                  <li key={m.month}>
                    <Link href={qs({ month: m.month, page: undefined })} className={cn("flex justify-between rounded-lg px-3 py-2 hover:bg-white/5", sp.month === m.month && "bg-white/5 font-bold")}>
                      <span>{formatDate(`${m.month}-15T12:00:00Z`, locale, { day: undefined })}</span>
                      <span className="text-muted tabular-nums">{m.count}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>}
      </div>
    </>
  );
}
