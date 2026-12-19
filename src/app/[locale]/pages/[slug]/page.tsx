import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, pick, type Locale } from "@/lib/i18n";
import { getSiteSettings } from "@/lib/settings";
import { getPageBySlug } from "@/lib/data/content";
import { pageMetadata } from "@/lib/seo";
import { stripHtml } from "@/lib/format";
import { PageHero } from "@/components/ui/primitives";

export const revalidate = 300;
export function generateStaticParams() {
  return [];
}

type Params = Promise<{ locale: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const page = await getPageBySlug(slug);
  if (!page) return {};
  return pageMetadata({ settings: await getSiteSettings(), locale, path: `/pages/${page.slug}`, title: pick(page, "title", locale), description: stripHtml(pick(page, "content", locale), 160) });
}

export default async function StaticPage({ params }: { params: Params }) {
  const { locale: raw, slug } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const page = await getPageBySlug(slug);
  if (!page) notFound();
  return (
    <>
      <PageHero title={pick(page, "title", locale)} />
      {/* content is sanitized on save */}
      <div className="container-site max-w-4xl py-12 prose-article" dangerouslySetInnerHTML={{ __html: pick(page, "content", locale) }} />
    </>
  );
}
