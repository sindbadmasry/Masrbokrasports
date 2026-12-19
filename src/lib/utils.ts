import clsx, { type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

const AR_TRANSLIT: Record<string, string> = {
  ا: "a", أ: "a", إ: "e", آ: "a", ب: "b", ت: "t", ث: "th", ج: "g", ح: "h", خ: "kh", د: "d", ذ: "z", ر: "r",
  ز: "z", س: "s", ش: "sh", ص: "s", ض: "d", ط: "t", ظ: "z", ع: "a", غ: "gh", ف: "f", ق: "q", ك: "k", ل: "l",
  م: "m", ن: "n", ه: "h", ة: "a", و: "w", ؤ: "o", ي: "y", ى: "a", ئ: "e", ء: "",
};

/** URL-safe slug (a-z0-9 and dashes). Arabic is transliterated so links stay readable and SEO friendly. */
export function slugify(input: string, maxLength = 80): string {
  const transliterated = Array.from(input.normalize("NFKD"))
    .map((ch) => AR_TRANSLIT[ch] ?? ch)
    .join("")
    .replace(/[\u0300-\u036f\u064B-\u065F\u0670]/g, "");
  const slug = transliterated
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength)
    .replace(/-+$/g, "");
  return slug || "item";
}

export function uniqueSuffix() {
  return Math.random().toString(36).slice(2, 7);
}

export function initials(name: string, max = 2) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, max)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}
