import Link from "next/link";
import { Clock, PlayCircle, Zap } from "lucide-react";
import type { NewsCard as NewsCardData } from "@/lib/data/news";
import { pick, type Locale } from "@/lib/i18n/config";
import { formatDate } from "@/lib/format";
import { AppImage } from "@/components/ui/app-image";
import { cn } from "@/lib/utils";

function CategoryPill({ news, locale }: { news: NewsCardData; locale: Locale }) {
  if (!news.category) return null;
  return (
    <span
      className="inline-block rounded-md px-2 py-0.5 text-[11px] font-black text-white"
      style={{ backgroundColor: news.category.color ?? "var(--brand)" }}
    >
      {pick(news.category, "name", locale)}
    </span>
  );
}

function Cover({ news, locale, sizes, priority }: { news: NewsCardData; locale: Locale; sizes: string; priority?: boolean }) {
  return news.cover_url ? (
    <AppImage
      src={news.cover_url}
      alt={news.cover_alt || pick(news, "title", locale)}
      fill
      sizes={sizes}
      priority={priority}
      className="object-cover transition duration-700 group-hover:scale-105"
    />
  ) : (
    <div className="absolute inset-0 bg-gradient-to-br from-brand/40 via-surface-3 to-surface" />
  );
}

export function NewsCard({
  news,
  locale,
  variant = "default",
  breakingLabel,
}: {
  news: NewsCardData;
  locale: Locale;
  variant?: "default" | "large" | "compact" | "horizontal";
  breakingLabel?: string;
}) {
  const href = `/${locale}/news/${news.slug}`;
  const title = pick(news, "title", locale);
  const excerpt = pick(news, "excerpt", locale);

  if (variant === "compact") {
    return (
      <Link href={href} className="group flex gap-3 rounded-xl p-2 transition hover:bg-white/5">
        <div className="relative aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-lg">
          <Cover news={news} locale={locale} sizes="112px" />
        </div>
        <div className="min-w-0">
          <CategoryPill news={news} locale={locale} />
          <h3 className="mt-1 line-clamp-2 text-sm leading-snug font-bold group-hover:text-accent">{title}</h3>
          <p className="mt-1 text-xs text-muted">{formatDate(news.published_at, locale)}</p>
        </div>
      </Link>
    );
  }

  if (variant === "large") {
    return (
      <Link href={href} className="group relative block min-h-[22rem] overflow-hidden rounded-2xl border border-line lg:min-h-full">
        <Cover news={news} locale={locale} sizes="(min-width: 1024px) 60vw, 100vw" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
          <div className="flex items-center gap-2">
            {news.is_breaking && breakingLabel && (
              <span className="flex items-center gap-1 rounded-md bg-live px-2 py-0.5 text-[11px] font-black">
                <Zap size={12} /> {breakingLabel}
              </span>
            )}
            <CategoryPill news={news} locale={locale} />
          </div>
          <h3 className="mt-3 text-2xl leading-tight font-black sm:text-3xl">{title}</h3>
          {excerpt && <p className="mt-2 line-clamp-2 text-sm text-white/75">{excerpt}</p>}
          <p className="mt-3 flex items-center gap-1.5 text-xs text-white/60">
            <Clock size={13} /> {formatDate(news.published_at, locale)}
          </p>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={href}
      className={cn(
        "group flex overflow-hidden rounded-2xl border border-line bg-surface transition hover:-translate-y-1 hover:border-white/20 hover:shadow-[0_20px_40px_-20px_rgb(0_0_0/0.8)]",
        variant === "horizontal" ? "flex-row" : "flex-col",
      )}
    >
      <div className={cn("relative overflow-hidden", variant === "horizontal" ? "w-2/5 shrink-0" : "aspect-[16/10]")}>
        <Cover news={news} locale={locale} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
        {news.video_url && <PlayCircle className="absolute end-3 top-3 drop-shadow" size={28} />}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-2">
          {news.is_breaking && breakingLabel && (
            <span className="rounded-md bg-live px-2 py-0.5 text-[11px] font-black">{breakingLabel}</span>
          )}
          <CategoryPill news={news} locale={locale} />
        </div>
        <h3 className="mt-2 line-clamp-2 text-lg leading-snug font-bold group-hover:text-accent">{title}</h3>
        {excerpt && variant !== "horizontal" && <p className="mt-2 line-clamp-2 text-sm text-muted">{excerpt}</p>}
        <p className="mt-auto pt-3 text-xs text-muted">{formatDate(news.published_at, locale)}</p>
      </div>
    </Link>
  );
}
