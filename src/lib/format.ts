import { publicEnv } from "@/lib/env";
import type { Locale } from "@/lib/i18n/config";

const tz = publicEnv.timezone;
const intlLocale = (locale: Locale) => (locale === "ar" ? "ar-EG" : "en-GB");

export function formatDate(value: string | Date | null | undefined, locale: Locale, opts?: Intl.DateTimeFormatOptions) {
  if (!value) return "";
  return new Intl.DateTimeFormat(intlLocale(locale), {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: tz,
    ...opts,
  }).format(new Date(value));
}

export function formatShortDate(value: string | Date | null | undefined, locale: Locale) {
  return formatDate(value, locale, { day: "numeric", month: "short", year: undefined, weekday: "short" });
}

export function formatTime(value: string | Date | null | undefined, locale: Locale) {
  if (!value) return "";
  return new Intl.DateTimeFormat(intlLocale(locale), { hour: "2-digit", minute: "2-digit", timeZone: tz }).format(
    new Date(value),
  );
}

export function formatDateTime(value: string | Date | null | undefined, locale: Locale) {
  if (!value) return "";
  return `${formatDate(value, locale, { weekday: "long" })} · ${formatTime(value, locale)}`;
}

export function formatNumber(value: number | null | undefined, locale: Locale, opts?: Intl.NumberFormatOptions) {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat(intlLocale(locale), opts).format(value);
}

export function formatPercent(value: number | null | undefined, locale: Locale) {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat(intlLocale(locale), { style: "percent", maximumFractionDigits: 0 }).format(value);
}

export function ageFrom(birthDate: string | null | undefined, now = new Date()) {
  if (!birthDate) return null;
  const b = new Date(birthDate);
  let age = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
  return age;
}

/** Rough reading time from HTML content (200 wpm). */
export function readingMinutes(html: string | null | undefined) {
  if (!html) return 1;
  const words = html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export function stripHtml(html: string | null | undefined, max = 200) {
  if (!html) return "";
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}
