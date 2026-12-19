import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary, isLocale, pick, type Locale } from "@/lib/i18n";
import { getSiteSettings } from "@/lib/settings";
import { getStaffBySlug } from "@/lib/data/people";
import { pageMetadata } from "@/lib/seo";
import { formatDate, stripHtml } from "@/lib/format";
import { AppImage } from "@/components/ui/app-image";
import { Card } from "@/components/ui/primitives";

export const revalidate = 60;
export function generateStaticParams() {
  return [];
}

type Params = Promise<{ locale: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const s = await getStaffBySlug(slug);
  if (!s) return {};
  return pageMetadata({ settings: await getSiteSettings(), locale, path: `/team/staff/${s.slug}`, title: pick(s, "full_name", locale), description: stripHtml(pick(s, "bio", locale), 160), image: s.photo_url, type: "profile" });
}

export default async function StaffPage({ params }: { params: Params }) {
  const { locale: raw, slug } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const s = await getStaffBySlug(slug);
  if (!s) notFound();
  const name = pick(s, "full_name", locale);
  const title = pick(s, "title", locale) || dict.team.staffRoles[s.role];
  const bio = pick(s, "bio", locale);

  return (
    <div className="container-site py-12">
      <Link href={`/${locale}/team`} className="text-sm text-muted hover:text-fg">← {dict.team.title}</Link>
      <div className="mt-6 grid gap-8 md:grid-cols-[340px_1fr]">
        <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-line bg-surface-2">
          {s.photo_url && <AppImage src={s.photo_url} alt={name} fill priority sizes="340px" className="object-cover object-top" />}
        </div>
        <div>
          <p className="font-black text-accent">{title}</p>
          <h1 className="mt-2 text-4xl font-black">{name}</h1>
          <Card className="mt-6 p-5">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-muted">{dict.team.title}</dt><dd className="font-bold">{dict.team.staffRoles[s.role]}</dd></div>
              {s.nationality && <div><dt className="text-muted">{dict.team.nationality}</dt><dd className="font-bold">{s.nationality}</dd></div>}
              {s.joined_at && <div><dt className="text-muted">{dict.team.joined}</dt><dd className="font-bold">{formatDate(s.joined_at, locale)}</dd></div>}
              {s.birth_date && <div><dt className="text-muted">{dict.team.birthDate}</dt><dd className="font-bold">{formatDate(s.birth_date, locale)}</dd></div>}
            </dl>
          </Card>
          {bio && (
            <section className="mt-8">
              <h2 className="mb-3 text-xl font-black">{dict.team.bio}</h2>
              <p className="leading-loose whitespace-pre-line text-fg/90">{bio}</p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
