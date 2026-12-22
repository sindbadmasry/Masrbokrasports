import Link from "next/link";
import { Mail, MapPin, Phone, Rss } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { SocialLinks, type SocialMap } from "./social-links";
import { NewsletterForm } from "./newsletter-form";
import { STATIC_PREVIEW, withBasePath } from "@/lib/static-preview";
import type { NavItem } from "./header";

export function SiteFooter({
  locale,
  dict,
  siteName,
  slogan,
  logoUrl,
  nav,
  social,
  contact,
  pages,
}: {
  locale: Locale;
  dict: Dictionary;
  siteName: string;
  slogan: string;
  logoUrl: string;
  nav: NavItem[];
  social: SocialMap;
  contact: { email: string; phone: string; address: string };
  pages: { slug: string; title: string }[];
}) {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-20 border-t border-line bg-surface">
      <div className="h-1 w-full bg-gradient-to-r from-brand via-accent to-brand" aria-hidden />
      <div className="container-site grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <Link href={`/${locale}`} className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={withBasePath(logoUrl)} alt="" width={56} height={56} className="h-14 w-14 object-contain" />
            <span className="text-lg font-black">{siteName}</span>
          </Link>
          {slogan && <p className="text-sm text-muted">{slogan}</p>}
          <SocialLinks social={social} />
        </div>

        <div>
          <h3 className="mb-4 font-black">{dict.footer.quickLinks}</h3>
          <ul className="grid grid-cols-2 gap-2 text-sm text-muted">
            {nav.map((n) => (
              <li key={n.key}>
                <Link href={n.href} className="hover:text-fg">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-4 font-black">{dict.contact.info}</h3>
          <ul className="space-y-3 text-sm text-muted">
            {contact.address && (
              <li className="flex gap-2">
                <MapPin size={16} className="mt-0.5 shrink-0 text-brand" /> {contact.address}
              </li>
            )}
            {contact.phone && (
              <li className="flex gap-2">
                <Phone size={16} className="mt-0.5 shrink-0 text-brand" />
                <a href={`tel:${contact.phone}`} dir="ltr" className="hover:text-fg">{contact.phone}</a>
              </li>
            )}
            {contact.email && (
              <li className="flex gap-2">
                <Mail size={16} className="mt-0.5 shrink-0 text-brand" />
                <a href={`mailto:${contact.email}`} className="hover:text-fg">{contact.email}</a>
              </li>
            )}
            <li>
              <Link href={`/${locale}/contact`} className="font-bold text-fg hover:text-brand">
                {dict.nav.contact} ←
              </Link>
            </li>
          </ul>
          <h3 className="mt-6 mb-3 font-black">{dict.footer.legal}</h3>
          <ul className="space-y-2 text-sm text-muted">
            {pages.map((p) => (
              <li key={p.slug}>
                <Link href={`/${locale}/pages/${p.slug}`} className="hover:text-fg">
                  {p.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-2 font-black">{dict.common.newsletterTitle}</h3>
          <p className="mb-4 text-sm text-muted">{dict.common.newsletterText}</p>
          <NewsletterForm
            locale={locale}
            labels={{
              placeholder: dict.common.emailPlaceholder,
              submit: dict.common.subscribe,
              success: dict.common.subscribed,
              sending: dict.common.sending,
              staticNote: dict.common.staticFormNotice,
            }}
          />
          <a href={withBasePath(`/feed.xml?lang=${locale}`)} className="mt-4 inline-flex items-center gap-2 text-sm text-muted hover:text-accent">
            <Rss size={16} /> {dict.common.rss}
          </a>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="container-site flex flex-col items-center justify-between gap-2 py-5 text-xs text-muted sm:flex-row">
          <p>
            © {year} {siteName}. {dict.footer.rights}.
          </p>
          {!STATIC_PREVIEW && (
            <Link href="/admin/login" className="hover:text-fg" prefetch={false}>
              {dict.footer.admin}
            </Link>
          )}
        </div>
      </div>
    </footer>
  );
}
