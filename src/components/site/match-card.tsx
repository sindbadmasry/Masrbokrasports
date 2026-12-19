import Link from "next/link";
import { MapPin } from "lucide-react";
import type { MatchListItem, TeamLite } from "@/lib/data/matches";
import type { Dictionary } from "@/lib/i18n";
import { pick, type Locale } from "@/lib/i18n/config";
import { formatShortDate, formatTime } from "@/lib/format";
import { TeamCrest } from "@/components/ui/team-crest";
import { Badge, LiveDot } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export function MatchStatusBadge({ status, minute, dict }: { status: MatchListItem["status"]; minute?: number | null; dict: Dictionary }) {
  if (status === "live")
    return (
      <Badge tone="live">
        <LiveDot className="bg-white" /> {minute ? `${minute}'` : dict.matchStatus.live}
      </Badge>
    );
  if (status === "half_time") return <Badge tone="warning">{dict.matchStatus.half_time}</Badge>;
  if (status === "full_time") return <Badge>{dict.matchStatus.full_time}</Badge>;
  if (status === "postponed") return <Badge tone="warning">{dict.matchStatus.postponed}</Badge>;
  if (status === "cancelled") return <Badge tone="danger">{dict.matchStatus.cancelled}</Badge>;
  return <Badge tone="brand">{dict.matchStatus.scheduled}</Badge>;
}

export function resultFor(m: Pick<MatchListItem, "home_team_id" | "away_team_id" | "home_score" | "away_score" | "status">, teamId?: string) {
  if (!teamId || m.status !== "full_time" || m.home_score === null || m.away_score === null) return null;
  const isHome = m.home_team_id === teamId;
  const gf = isHome ? m.home_score : m.away_score;
  const ga = isHome ? m.away_score : m.home_score;
  return gf > ga ? "W" : gf < ga ? "L" : "D";
}

function TeamSide({ team, locale, align }: { team: TeamLite | null; locale: Locale; align: "start" | "end" }) {
  const name = pick(team, "name", locale);
  return (
    <div className={cn("flex min-w-0 flex-1 items-center gap-3", align === "end" && "flex-row-reverse text-end")}>
      <TeamCrest name={name} logoUrl={team?.logo_url} shortName={team?.short_name} size={40} />
      <span className={cn("truncate font-bold", team?.is_own_club && "text-accent")}>{name}</span>
    </div>
  );
}

export function MatchRow({
  match,
  locale,
  dict,
  ownTeamId,
}: {
  match: MatchListItem;
  locale: Locale;
  dict: Dictionary;
  ownTeamId?: string;
}) {
  const showScore = ["live", "half_time", "full_time"].includes(match.status);
  const r = resultFor(match, ownTeamId);
  return (
    <Link
      href={`/${locale}/matches/${match.slug}`}
      className="group block rounded-2xl border border-line bg-surface p-4 transition hover:border-white/20 hover:bg-surface-2"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span className="font-bold">
          {pick(match.competition, "name", locale)}
          {match.round && ` · ${dict.match.round} ${match.round}`}
        </span>
        <span className="flex items-center gap-2">
          {formatShortDate(match.kickoff_at, locale)}
          <MatchStatusBadge status={match.status} minute={match.live_minute} dict={dict} />
        </span>
      </div>
      <div className="flex items-center gap-3">
        <TeamSide team={match.home} locale={locale} align="start" />
        <div
          className={cn(
            "flex min-w-20 shrink-0 flex-col items-center rounded-xl px-3 py-1.5 font-black tabular-nums",
            showScore ? "bg-surface-3 text-xl" : "bg-brand-soft text-sm",
            r === "W" && "ring-2 ring-success/60",
            r === "L" && "ring-2 ring-danger/60",
          )}
          dir="ltr"
        >
          {showScore ? `${match.home_score ?? 0} - ${match.away_score ?? 0}` : formatTime(match.kickoff_at, locale)}
          {match.home_penalties !== null && match.away_penalties !== null && (
            <span className="text-[10px] font-bold text-muted">
              ({match.home_penalties} - {match.away_penalties})
            </span>
          )}
        </div>
        <TeamSide team={match.away} locale={locale} align="end" />
      </div>
      {match.venue && (
        <p className="mt-3 flex items-center gap-1 text-xs text-muted">
          <MapPin size={12} /> {match.venue}
        </p>
      )}
    </Link>
  );
}

export function FormBadges({ form }: { form: ("W" | "D" | "L")[] }) {
  return (
    <span className="inline-flex gap-1" dir="ltr">
      {form.map((f, i) => (
        <span
          key={i}
          className={cn(
            "grid h-5 w-5 place-items-center rounded text-[10px] font-black text-white",
            f === "W" && "bg-success",
            f === "D" && "bg-slate-500",
            f === "L" && "bg-danger",
          )}
        >
          {f}
        </span>
      ))}
    </span>
  );
}
