"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { buttonClass } from "@/components/ui/primitives";

const COPY = {
  ar: {
    notFoundTitle: "الصفحة غير موجودة",
    notFoundText: "ربما تم نقل الصفحة أو حذفها، أو أن الرابط غير صحيح.",
    errorTitle: "حدث خطأ غير متوقع",
    errorText: "تعذر تحميل هذا الجزء من الصفحة. حاول مرة أخرى.",
    home: "العودة للرئيسية",
    retry: "إعادة المحاولة",
    search: "ابحث في الموقع",
  },
  en: {
    notFoundTitle: "Page not found",
    notFoundText: "The page may have moved or been removed, or the link is incorrect.",
    errorTitle: "Something went wrong",
    errorText: "We couldn't load this part of the page. Please try again.",
    home: "Back to home",
    retry: "Try again",
    search: "Search the site",
  },
} as const;

export function StatusPage({ kind, onRetry, digest }: { kind: "notFound" | "error"; onRetry?: () => void; digest?: string }) {
  const params = useParams<{ locale?: string }>();
  const locale = params?.locale === "en" ? "en" : "ar";
  const t = COPY[locale];
  return (
    <section className="container-site grid min-h-[60vh] place-items-center py-20 text-center">
      <div className="max-w-lg">
        <p aria-hidden className="bg-gradient-to-b from-brand to-accent bg-clip-text text-8xl font-black text-transparent">
          {kind === "notFound" ? "404" : "!"}
        </p>
        <h1 className="mt-4 text-3xl font-black">{kind === "notFound" ? t.notFoundTitle : t.errorTitle}</h1>
        <p className="mt-3 text-muted">{kind === "notFound" ? t.notFoundText : t.errorText}</p>
        {digest && <p className="mt-2 font-mono text-xs text-muted" dir="ltr">ref: {digest}</p>}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {onRetry && (
            <button type="button" onClick={onRetry} className={buttonClass("primary")}>
              {t.retry}
            </button>
          )}
          <Link href={`/${locale}`} className={buttonClass(onRetry ? "outline" : "primary")}>
            {t.home}
          </Link>
          {kind === "notFound" && (
            <Link href={`/${locale}/search`} className={buttonClass("outline")}>
              {t.search}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
