export const locales = ["ar", "en"] as const;
export type Locale = (typeof locales)[number];

export function isLocale(value: string | undefined | null): value is Locale {
  return value === "ar" || value === "en";
}

export function dirOf(locale: Locale) {
  return locale === "ar" ? "rtl" : "ltr";
}

export const LOCALE_COOKIE = "NEXT_LOCALE";

/**
 * Pick the localized value of a bilingual column (`title_ar` / `title_en`),
 * falling back to the other language when the requested one is empty.
 */
export function pick<T extends object>(row: T | null | undefined, field: string, locale: Locale): string {
  if (!row) return "";
  const record = row as Record<string, unknown>;
  const primary = record[`${field}_${locale}`];
  if (typeof primary === "string" && primary.trim()) return primary;
  const other = record[`${field}_${locale === "ar" ? "en" : "ar"}`];
  return typeof other === "string" ? other : "";
}

/** Prefix an internal path with the locale. */
export function localePath(locale: Locale, path = "/") {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return clean === "/" ? `/${locale}` : `/${locale}${clean}`;
}
