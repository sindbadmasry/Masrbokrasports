import { withBasePath } from "@/lib/static-preview";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, Clock, Eye, PenLine } from "lucide-react";
import { getDictionary, isLocale, pick, type Locale } from "@/lib/i18n";
import { getSiteSettings } from "@/lib/settings";
import { getApprovedComments, getNewsBySlug, getRelatedNews } from "@/lib/data/news";
import { absoluteUrl, jsonLd, pageMetadata } from "@/lib/seo";
import { formatDate, formatNumber, readingMinutes, stripHtml } from "@/lib/format";
import { embedUrlFor, isDirectVideoFile } from "@/lib/video";
import { AppImage } from "@/components/ui/app-image";
import { NewsCard } from "@/components/site/news-card";
import { ShareButtons } from "@/components/site/share-buttons";
import { CommentForm } from "@/components/site/forms";
import { ViewTracker } from "@/components/site/view-tracker";
import { SectionHeader } from "@/components/ui/primitives";

export const revalidate = 60;

export function generateStaticParams() {
  return [];
}

type Params = Promise<{ locale: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const news = await getNewsBySlug(slug);
  if (!news) return {};
  const title = news.seo_title || pick(news, "title", locale);
  return pageMetadata({
    settings: await getSiteSettings(),
    locale,
    path: `/news/${news.slug}`,
    title,
    description: news.seo_description || pick(news, "excerpt", locale) || stripHtml(pick(news, "content", locale), 160),
    image: news.cover_url,
    type: "article",
    publishedTime: news.published_at,
  });
}

export default async function ArticlePage({ params }: { params: Params }) {
  const { locale: raw, slug } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const news = await getNewsBySlug(slug);
  if (!news) notFound();

  const [related, comments, settings] = await Promise.all([
    getRelatedNews(news.id, news.category_id),
    news.allow_comments ? getApprovedComments(news.id) : Promise.resolve([]),
    getSiteSettings(),
  ]);

  const title = pick(news, "title", locale);
  const content = pick(news, "content", locale); // sanitized on save (src/lib/sanitize.ts)
  const excerpt = pick(news, "excerpt", locale);
  const url = absoluteUrl(`/${locale}/news/${news.slug}`);
  const video = news.video_url ? embedUrlFor(news.video_url) : null;
  const tags = (news.tags ?? []).map((t) => t.tag).filter(Boolean);
  const siteName = locale === "ar" ? settings.identity.name_ar : settings.identity.name_en;

  const articleLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: title,
    description: excerpt || stripHtml(content, 160),
    image: news.cover_url ? [absoluteUrl(news.cover_url)] : undefined,
    datePublished: news.published_at,
    dateModified: news.updated_at,
    author: { "@type": "Person", name: news.author_name || siteName },
    publisher: { "@type": "Organization", name: siteName, logo: { "@type": "ImageObject", url: absoluteUrl(settings.identity.logo_url || "/brand/crest.svg") } },
    mainEntityOfPage: url,
    inLanguage: locale,
  };

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(articleLd)} />
      <ViewTracker newsId={news.id} countPage={false} />
      <header className="relative">
        <div className="relative h-[46vh] min-h-[320px] max-h-[560px] overflow-hidden">
          {news.cover_url ? (
            <AppImage src={news.cover_url} alt={news.cover_alt || title} fill priority sizes="100vw" className="object-cover" />
          ) : (
            <div className="absolute inset-0 bg-broadcast" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/60 to-transparent" />
        </div>
        <div className="container-site relative -mt-40 max-w-4xl">
          <nav aria-label="breadcrumb" className="mb-3 text-sm text-muted">
            <Link href={`/${locale}/news`} className="hover:text-fg">{dict.news.title}</Link>
            {news.category && (
              <>
                {" / "}
                <Link href={`/${locale}/news?category=${news.category.slug}`} className="hover:text-fg">
                  {pick(news.category, "name", locale)}
                </Link>
              </>
            )}
          </nav>
          {news.is_breaking && <span className="mb-3 inline-block rounded-md bg-live px-2.5 py-1 text-xs font-black">{dict.home.breaking}</span>}
          <h1 className="text-3xl leading-tight font-black text-balance sm:text-5xl">{title}</h1>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
            {news.author_name && (
              <span className="flex items-center gap-1.5"><PenLine size={15} /> {dict.news.by} {news.author_name}</span>
            )}
            <span className="flex items-center gap-1.5"><CalendarDays size={15} /> <time dateTime={news.published_at ?? undefined}>{formatDate(news.published_at, locale)}</time></span>
            <span className="flex items-center gap-1.5"><Clock size={15} /> {readingMinutes(content)} {dict.news.readingTime}</span>
            <span className="flex items-center gap-1.5"><Eye size={15} /> {formatNumber(news.views, locale)} {dict.news.views}</span>
          </div>
        </div>
      </header>

      <div className="container-site max-w-4xl py-10">
        {excerpt && <p className="mb-8 border-s-4 border-brand ps-4 text-lg font-bold text-fg/90">{excerpt}</p>}
        {video && (
          <div className="mb-8 overflow-hidden rounded-2xl border border-line">
            <iframe src={video} title={title} className="aspect-video w-full" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen loading="lazy" />
          </div>
        )}
        {!video && news.video_url && isDirectVideoFile(news.video_url) && (
          <video src={withBasePath(news.video_url)} controls className="mb-8 w-full rounded-2xl" preload="metadata" />
        )}
        <div className="prose-article" dangerouslySetInnerHTML={{ __html: content }} />

        {tags.length > 0 && (
          <ul className="mt-10 flex flex-wrap gap-2">
            {tags.map((t) => (
              <li key={t!.id}>
                <Link href={`/${locale}/news?tag=${t!.slug}`} className="inline-block rounded-lg border border-line px-3 py-1.5 text-xs font-bold hover:border-brand">
                  #{pick(t, "name", locale)}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-8 border-y border-line py-5">
          <ShareButtons url={url} title={title} labels={{ share: dict.common.share, copyLink: dict.common.copyLink, copied: dict.common.copied }} />
        </div>

        <section className="mt-12" aria-labelledby="comments-title">
          <h2 id="comments-title" className="mb-6 text-2xl font-black">
            {dict.news.comments} <span className="text-muted">({comments.length})</span>
          </h2>
          {news.allow_comments ? (
            <>
              {comments.length === 0 ? (
                <p className="mb-6 text-muted">{dict.news.noComments}</p>
              ) : (
                <ul className="mb-8 space-y-4">
                  {comments.map((c) => (
                    <li key={c.id} className="rounded-2xl border border-line bg-surface p-4">
                      <p className="flex items-center justify-between gap-2 text-sm">
                        <b>{c.author_name}</b>
                        <time className="text-xs text-muted" dateTime={c.created_at}>{formatDate(c.created_at, locale)}</time>
                      </p>
                      <p className="mt-2 whitespace-pre-line text-fg/90">{c.body}</p>
                    </li>
                  ))}
                </ul>
              )}
              <div className="rounded-2xl border border-line bg-surface p-5">
                <h3 className="mb-4 font-black">{dict.news.addComment}</h3>
                <CommentForm dict={dict} newsId={news.id} />
              </div>
            </>
          ) : (
            <p className="text-muted">{dict.news.commentsClosed}</p>
          )}
        </section>
      </div>

      {related.length > 0 && (
        <section className="container-site pb-10">
          <SectionHeader title={dict.news.related} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((n) => (
              <NewsCard key={n.id} news={n} locale={locale} breakingLabel={dict.home.breaking} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
