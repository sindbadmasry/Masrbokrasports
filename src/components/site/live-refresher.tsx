"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { LiveDot } from "@/components/ui/primitives";
import { STATIC_PREVIEW } from "@/lib/static-preview";

/** Re-fetches the server-rendered match page while the match is live. */
export function LiveRefresher({ active, intervalMs = 20_000, label }: { active: boolean; intervalMs?: number; label: string }) {
  const router = useRouter();
  useEffect(() => {
    if (!active || STATIC_PREVIEW) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [active, intervalMs, router]);
  if (!active || STATIC_PREVIEW) return null;
  return (
    <span className="inline-flex items-center gap-2 text-xs font-bold text-live" aria-live="polite">
      <LiveDot /> {label}
    </span>
  );
}
