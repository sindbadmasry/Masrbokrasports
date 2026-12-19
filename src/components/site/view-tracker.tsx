"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { trackViewAction } from "@/app/actions/public";

/** Privacy-friendly page view counter (aggregated per day & path, no personal data). */
export function ViewTracker({ newsId, countPage = true }: { newsId?: string; countPage?: boolean }) {
  const pathname = usePathname();
  useEffect(() => {
    const t = window.setTimeout(() => {
      trackViewAction(countPage ? pathname : null, newsId).catch(() => undefined);
    }, 1200);
    return () => window.clearTimeout(t);
  }, [pathname, newsId, countPage]);
  return null;
}
