"use client";

import { useNow } from "@/lib/hooks/use-local-storage";

export function Countdown({
  target,
  labels,
}: {
  target: string;
  labels: { days: string; hours: string; minutes: string; seconds: string };
}) {
  const now = useNow(1000);

  const diff = now === null ? null : Math.max(0, new Date(target).getTime() - now);
  const parts =
    diff === null
      ? null
      : [
          { v: Math.floor(diff / 86_400_000), l: labels.days },
          { v: Math.floor((diff / 3_600_000) % 24), l: labels.hours },
          { v: Math.floor((diff / 60_000) % 60), l: labels.minutes },
          { v: Math.floor((diff / 1000) % 60), l: labels.seconds },
        ];

  return (
    <div className="grid grid-cols-4 gap-2" role="timer" aria-live="off">
      {(parts ?? [0, 1, 2, 3].map(() => null)).map((p, i) => (
        <div key={i} className="rounded-xl border border-line bg-black/30 px-2 py-3 text-center">
          <div className="text-2xl font-black tabular-nums sm:text-3xl" suppressHydrationWarning>
            {p ? String(p.v).padStart(2, "0") : "--"}
          </div>
          <div className="mt-1 text-[11px] font-bold text-muted">
            {[labels.days, labels.hours, labels.minutes, labels.seconds][i]}
          </div>
        </div>
      ))}
    </div>
  );
}
