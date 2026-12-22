"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { trackViewAction } from "@/app/actions/public";
import { STATIC_PREVIEW } from "@/lib/static-preview";

/** Privacy-friendly page view counter (aggregated per day & path, no personal data). */
export function ViewTracker({ newsId, countPage = true }: { newsId?: string; countPage?: boolean }) {
  const pathname = usePathname();
  useEffect(() => {
    if (STATIC_PREVIEW) return;
    const t = window.setTimeout(() => {
      trackViewAction(countPage ? pathname : null, newsId).catch(() => undefined);
    }, 1200);
    return () => window.clearTimeout(t);
  }, [pathname, newsId, countPage]);
  return null;
}
