import Link from "next/link";
import type { MatchListItem } from "@/lib/data/matches";
import type { Dictionary } from "@/lib/i18n";
import { pick, type Locale } from "@/lib/i18n/config";
import { formatShortDate, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { LiveDot } from "@/components/ui/primitives";

function TickerItem({ m, locale, dict }: { m: MatchListItem; locale: Locale; dict: Dictionary }) {
  const live = m.status === "live" || m.status === "half_time";
  const played = m.status === "full_time";
  return (
    <Link
      href={`/${locale}/matches/${m.slug}`}
      className="flex shrink-0 items-center gap-3 border-e border-line px-5 py-2.5 text-sm transition hover:bg-white/5"
    >
      <span className="flex flex-col leading-tight">
        <span className="text-[11px] text-muted">
          {pick(m.competition, "name", locale)}
          {m.round && ` · ${dict.match.round} ${m.round}`}
        </span>
        <span className="flex items-center gap-2 font-bold">
          <span>{m.home?.short_name || pick(m.home, "name", locale)}</span>
          <span
            className={cn(
              "rounded-md px-2 py-0.5 font-black tabular-nums",
              live ? "bg-live text-white" : played ? "bg-white/10" : "bg-brand-soft text-fg",
            )}
          >
            {played || live ? `${m.home_score ?? 0} - ${m.away_score ?? 0}` : formatTime(m.kickoff_at, locale)}
          </span>
          <span>{m.away?.short_name || pick(m.away, "name", locale)}</span>
        </span>
      </span>
      <span className="flex items-center gap-1.5 text-[11px] font-bold text-muted">
        {live ? (
          <>
            <LiveDot /> <span className="text-live">{m.live_minute ? `${m.live_minute}'` : dict.matchStatus[m.status]}</span>
          </>
        ) : played ? (
          dict.matchStatus.full_time
        ) : (
          formatShortDate(m.kickoff_at, locale)
        )}
      </span>
    </Link>
  );
}

export function MatchTicker({ matches, locale, dict }: { matches: MatchListItem[]; locale: Locale; dict: Dictionary }) {
  if (!matches.length) return null;
  const loop = matches.length >= 4;
  return (
    <div className="border-b border-line bg-surface/80" aria-label={dict.home.matchCenter}>
      <div className="container-site flex items-stretch">
        <Link
          href={`/${locale}/matches`}
          className="z-10 hidden shrink-0 items-center bg-brand px-4 text-xs font-black tracking-wider text-white uppercase sm:flex"
        >
          {dict.home.matchCenter}
        </Link>
        <div className="group relative flex-1 overflow-hidden">
          <div className={cn("ticker-track flex w-max", loop && "animate-ticker group-hover:[animation-play-state:paused]")}>
            {matches.map((m) => (
              <TickerItem key={m.id} m={m} locale={locale} dict={dict} />
            ))}
            {loop &&
              matches.map((m) => (
                <div key={`dup-${m.id}`} aria-hidden className="flex">
                  <TickerItem m={m} locale={locale} dict={dict} />
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
