import { STATIC_PREVIEW, listPageSize } from "@/lib/static-preview";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary, isLocale, dirOf, type Locale } from "@/lib/i18n";
import { getSiteSettings } from "@/lib/settings";
import { getSeasons } from "@/lib/data/competitions";
import { listMedia } from "@/lib/data/content";
import { pageMetadata } from "@/lib/seo";
import { toGalleryItem } from "@/lib/media";
import { MediaGallery } from "@/components/site/media-gallery";
import { Pagination } from "@/components/site/pagination";
import { EmptyState, PageHero } from "@/components/ui/primitives";
import { Constants, type Enums } from "@/types/database";
import { cn } from "@/lib/utils";

type SP = Promise<{ type?: string; category?: string; season?: string; page?: string }>;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = getDictionary(locale);
  return pageMetadata({ settings: await getSiteSettings(), locale, path: "/media", title: dict.media.title, description: dict.media.subtitle });
}

export default async function MediaPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: SP }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const sp = await searchParams;
  const categories = Constants.public.Enums.media_category;
  const category = categories.includes(sp.category as Enums<"media_category">) ? (sp.category as Enums<"media_category">) : undefined;
  const type = sp.type === "image" || sp.type === "video" ? sp.type : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const [seasons, result] = await Promise.all([getSeasons(), listMedia({ type, category, seasonId: sp.season || undefined, page, pageSize: listPageSize(24) })]);

  const href = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ type, category, season: sp.season, ...over })) if (v) p.set(k, v);
    const s = p.toString();
    return `/${locale}/media${s ? `?${s}` : ""}`;
  };
  const chip = (active: boolean) => cn("shrink-0 rounded-full border px-4 py-2 text-sm font-bold", active ? "border-brand bg-brand text-white" : "border-line hover:border-white/30");

  return (
    <>
      <PageHero title={dict.media.title} subtitle={dict.media.subtitle} />
      <div className="container-site py-10">
        {!STATIC_PREVIEW && <><div className="mb-4 flex flex-wrap items-center gap-2">
          <Link href={href({ type: undefined, page: undefined })} className={chip(!type)}>{dict.common.all}</Link>
          <Link href={href({ type: "image", page: undefined })} className={chip(type === "image")}>{dict.media.photos}</Link>
          <Link href={href({ type: "video", page: undefined })} className={chip(type === "video")}>{dict.media.videos}</Link>
          <form method="get" className="ms-auto flex gap-2">
            {type && <input type="hidden" name="type" value={type} />}
            {category && <input type="hidden" name="category" value={category} />}
            <label htmlFor="season" className="sr-only">{dict.common.season}</label>
            <select id="season" name="season" defaultValue={sp.season ?? ""} className="rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm">
              <option value="">{dict.common.season}: {dict.common.all}</option>
              {seasons.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <button type="submit" className="rounded-xl bg-surface-3 px-4 text-sm font-bold">{dict.common.filter}</button>
          </form>
        </div>
        <nav aria-label={dict.news.categories} className="scrollbar-none mb-8 flex gap-2 overflow-x-auto pb-1">
          <Link href={href({ category: undefined, page: undefined })} className={chip(!category)}>{dict.common.all}</Link>
          {categories.map((c) => (
            <Link key={c} href={href({ category: c, page: undefined })} className={chip(category === c)}>
              {dict.media.categories[c]}
            </Link>
          ))}
        </nav></>}
        {result.items.length === 0 ? (
          <EmptyState title={dict.media.empty} />
        ) : (
          <MediaGallery
            items={result.items.map((m) => toGalleryItem(m, locale))}
            dir={dirOf(locale)}
            labels={{ close: dict.nav.close, previous: dict.common.previous, next: dict.common.next, play: dict.media.play, openOriginal: dict.media.openOriginal }}
          />
        )}
        <Pagination page={result.page} total={result.total} pageSize={result.pageSize} hrefFor={(p) => href({ page: p > 1 ? String(p) : undefined })} labels={{ previous: dict.common.previous, next: dict.common.next, page: dict.common.page }} />
      </div>
    </>
  );
}
