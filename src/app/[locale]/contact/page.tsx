import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Mail, MapPin, Phone } from "lucide-react";
import { getDictionary, isLocale, type Locale } from "@/lib/i18n";
import { getSiteSettings } from "@/lib/settings";
import { pageMetadata } from "@/lib/seo";
import { ContactForm } from "@/components/site/forms";
import { SocialLinks } from "@/components/site/social-links";
import { Card, PageHero } from "@/components/ui/primitives";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = getDictionary(locale);
  return pageMetadata({ settings: await getSiteSettings(), locale, path: "/contact", title: dict.contact.title, description: dict.contact.subtitle });
}

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const { contact, social } = await getSiteSettings();
  const address = locale === "ar" ? contact.address_ar : contact.address_en;
  const mapEmbed = contact.map_url.startsWith("https://www.google.com/maps/embed") ? contact.map_url : null;

  return (
    <>
      <PageHero title={dict.contact.title} subtitle={dict.contact.subtitle} />
      <div className="container-site grid gap-8 py-12 lg:grid-cols-[1fr_360px]">
        <Card className="p-6">
          <ContactForm dict={dict} />
        </Card>
        <aside className="space-y-6">
          <Card className="space-y-4 p-6">
            <h2 className="font-black">{dict.contact.info}</h2>
            {address && <p className="flex gap-3 text-sm"><MapPin size={18} className="shrink-0 text-brand" /> {address}</p>}
            {contact.phone && <p className="flex gap-3 text-sm"><Phone size={18} className="shrink-0 text-brand" /> <a href={`tel:${contact.phone}`} dir="ltr">{contact.phone}</a></p>}
            {contact.email && <p className="flex gap-3 text-sm"><Mail size={18} className="shrink-0 text-brand" /> <a href={`mailto:${contact.email}`}>{contact.email}</a></p>}
            {!address && !contact.phone && !contact.email && <p className="text-sm text-muted">{dict.common.noData}</p>}
          </Card>
          <Card className="p-6">
            <h2 className="mb-4 font-black">{dict.contact.follow}</h2>
            <SocialLinks social={social} />
          </Card>
          {mapEmbed && (
            <iframe src={mapEmbed} title={dict.contact.address} className="aspect-square w-full rounded-2xl border border-line" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          )}
        </aside>
      </div>
    </>
  );
}
