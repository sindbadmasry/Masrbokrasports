import Link from "next/link";
import { ArrowLeftRight, CircleDot, Flag, Square, Tv } from "lucide-react";
import type { MatchDetail } from "@/lib/data/matches";
import type { Dictionary } from "@/lib/i18n";
import { pick, type Locale } from "@/lib/i18n/config";
import { formationSlots, isFormation } from "@/lib/domain/formations";
import { cn } from "@/lib/utils";

type Lineup = MatchDetail["lineups"][number];
type MatchEvent = MatchDetail["events"][number];
type Stat = MatchDetail["stats"][number];

function lineupName(l: Lineup, locale: Locale) {
  return l.player ? pick(l.player, "short_name", locale) || pick(l.player, "full_name", locale) : l.player_name ?? "";
}

/** Tactical board: home team on the bottom half, away team on the top half. */
export function Pitch({
  homeLineup,
  awayLineup,
  homeFormation,
  awayFormation,
  locale,
}: {
  homeLineup: Lineup[];
  awayLineup: Lineup[];
  homeFormation: string | null;
  awayFormation: string | null;
  locale: Locale;
}) {
  const side = (lineup: Lineup[], formation: string | null, top: boolean, color: string) => {
    if (!isFormation(formation)) return null;
    const slots = formationSlots(formation);
    return slots.map((s) => {
      const l = lineup.find((x) => x.is_starter && x.slot === s.slot);
      if (!l) return null;
      // Each half: y 0..100 → 50%..96% (home, bottom) or 50%..4% (away, top). Away is mirrored horizontally.
      const y = top ? 4 + (s.y / 100) * 44 : 96 - (s.y / 100) * 44;
      const x = top ? 100 - s.x : s.x;
      return (
        <div key={`${top ? "a" : "h"}-${s.slot}`} className="absolute flex w-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center" style={{ left: `${x}%`, top: `${y}%` }}>
          <span className={cn("grid h-9 w-9 place-items-center rounded-full border-2 border-white/80 text-sm font-black shadow-lg", color)}>
            {l.shirt_number ?? ""}
          </span>
          <span className="mt-1 max-w-full truncate rounded bg-black/55 px-1.5 text-[11px] font-bold">
            {lineupName(l, locale)}
            {l.is_captain && " (C)"}
          </span>
        </div>
      );
    });
  };

  return (
    <div className="pitch relative mx-auto aspect-[68/105] w-full max-w-[520px] overflow-hidden rounded-2xl border border-white/10" dir="ltr">
      <svg viewBox="0 0 68 105" className="absolute inset-0 h-full w-full" aria-hidden>
        <g fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="0.4">
          <rect x="1" y="1" width="66" height="103" />
          <line x1="1" y1="52.5" x2="67" y2="52.5" />
          <circle cx="34" cy="52.5" r="9.15" />
          <rect x="13.85" y="1" width="40.3" height="16.5" />
          <rect x="24.85" y="1" width="18.3" height="5.5" />
          <rect x="13.85" y="87.5" width="40.3" height="16.5" />
          <rect x="24.85" y="98.5" width="18.3" height="5.5" />
          <path d="M 26.7 17.5 A 9.15 9.15 0 0 0 41.3 17.5" />
          <path d="M 26.7 87.5 A 9.15 9.15 0 0 1 41.3 87.5" />
        </g>
      </svg>
      {side(awayLineup, awayFormation, true, "bg-slate-200 text-slate-900")}
      {side(homeLineup, homeFormation, false, "bg-brand text-white")}
    </div>
  );
}

const EVENT_ICON: Partial<Record<MatchEvent["type"], React.ReactNode>> = {
  goal: <CircleDot size={16} className="text-green-400" />,
  penalty_goal: <CircleDot size={16} className="text-green-400" />,
  own_goal: <CircleDot size={16} className="text-red-400" />,
  penalty_missed: <CircleDot size={16} className="text-muted" />,
  yellow_card: <Square size={14} className="fill-yellow-400 text-yellow-400" />,
  second_yellow: <Square size={14} className="fill-orange-500 text-orange-500" />,
  red_card: <Square size={14} className="fill-red-500 text-red-500" />,
  substitution: <ArrowLeftRight size={16} className="text-sky-400" />,
  var: <Tv size={16} className="text-purple-300" />,
};

export function Timeline({
  events,
  homeTeamId,
  locale,
  dict,
}: {
  events: MatchEvent[];
  homeTeamId: string;
  locale: Locale;
  dict: Dictionary;
}) {
  if (!events.length) return <p className="text-muted">{dict.match.noEvents}</p>;
  const name = (p: { short_name_ar: string | null; short_name_en: string | null } | null, fallback: string | null) =>
    p ? pick(p, "short_name", locale) : fallback ?? "";

  return (
    <ol className="relative space-y-3 before:absolute before:inset-y-0 before:start-1/2 before:w-px before:bg-line">
      {events.map((e) => {
        const isMarker = ["kickoff", "half_time", "second_half", "full_time"].includes(e.type);
        const minute = `${e.minute}${e.extra_minute ? `+${e.extra_minute}` : ""}'`;
        if (isMarker || !e.team_id) {
          return (
            <li key={e.id} className="relative flex justify-center">
              <span className="relative z-10 flex items-center gap-2 rounded-full border border-line bg-surface-2 px-4 py-1 text-xs font-black">
                <Flag size={12} /> {dict.match.events[e.type]} {e.type !== "kickoff" && `· ${minute}`}
              </span>
            </li>
          );
        }
        const home = e.team_id === homeTeamId;
        const main = name(e.player, e.player_name);
        const rel = name(e.related, e.related_player_name);
        return (
          <li key={e.id} className={cn("relative grid grid-cols-2 gap-8")}>
            <div className={cn("flex", home ? "justify-end" : "col-start-2")}>
              <div className={cn("flex max-w-sm items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2", !home && "flex-row-reverse text-end")}>
                <span className="text-sm font-black text-accent tabular-nums">{minute}</span>
                {EVENT_ICON[e.type] ?? <CircleDot size={16} />}
                <span className="text-sm">
                  <b>{e.type === "substitution" ? `${dict.match.in}: ${main}` : main}</b>
                  <span className="block text-xs text-muted">
                    {e.type === "substitution"
                      ? `${dict.match.out}: ${rel}`
                      : rel && ["goal", "penalty_goal"].includes(e.type)
                        ? `${dict.match.assist}: ${rel}`
                        : dict.match.events[e.type]}
                    {pick(e, "detail", locale) && ` · ${pick(e, "detail", locale)}`}
                  </span>
                </span>
              </div>
            </div>
            <span className="absolute start-1/2 top-1/2 z-10 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg bg-brand rtl:translate-x-1/2" />
          </li>
        );
      })}
    </ol>
  );
}

const STAT_KEYS = ["possession", "shots", "shots_on_target", "corners", "fouls", "passes", "pass_accuracy", "yellow_cards", "red_cards", "offsides"] as const;

export function StatsBars({ home, away, dict }: { home: Stat | undefined; away: Stat | undefined; dict: Dictionary }) {
  if (!home && !away) return <p className="text-muted">{dict.match.noStats}</p>;
  return (
    <ul className="space-y-4">
      {STAT_KEYS.map((k) => {
        const h = home?.[k] ?? null;
        const a = away?.[k] ?? null;
        if (h === null && a === null) return null;
        const hv = h ?? 0;
        const av = a ?? 0;
        const total = hv + av || 1;
        const pct = k === "possession" || k === "pass_accuracy";
        return (
          <li key={k}>
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <b className="tabular-nums">{hv}{pct && "%"}</b>
              <span className="text-muted">{dict.match.statLabels[k]}</span>
              <b className="tabular-nums">{av}{pct && "%"}</b>
            </div>
            <div className="flex h-2 gap-1" dir="ltr">
              <div className="flex flex-1 justify-end overflow-hidden rounded-full bg-surface-3">
                <div className={cn("h-full rounded-full", hv >= av ? "bg-brand" : "bg-brand/50")} style={{ width: `${pct && k === "possession" ? hv : (hv / total) * 100}%` }} />
              </div>
              <div className="flex-1 overflow-hidden rounded-full bg-surface-3">
                <div className={cn("h-full rounded-full", av > hv ? "bg-slate-200" : "bg-slate-200/50")} style={{ width: `${pct && k === "possession" ? av : (av / total) * 100}%` }} />
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function LineupList({ lineup, locale, dict, coach }: { lineup: Lineup[]; locale: Locale; dict: Dictionary; coach: string | null }) {
  const starters = lineup.filter((l) => l.is_starter).sort((a, b) => (a.slot ?? 99) - (b.slot ?? 99));
  const subs = lineup.filter((l) => !l.is_starter);
  const row = (l: Lineup) => (
    <li key={l.id} className="flex items-center gap-3 border-b border-line/50 py-2 last:border-0">
      <span className="w-7 text-center font-black text-muted tabular-nums">{l.shirt_number ?? "–"}</span>
      {l.player ? (
        <Link href={`/${locale}/team/players/${l.player.slug}`} className="flex-1 font-bold hover:text-accent">
          {pick(l.player, "full_name", locale)}
        </Link>
      ) : (
        <span className="flex-1 font-bold">{l.player_name}</span>
      )}
      {l.is_captain && <span className="rounded bg-accent px-1.5 text-[10px] font-black text-black">C</span>}
      {l.position_code && <span className="text-xs text-muted">{l.position_code}</span>}
      {l.rating !== null && <span className="rounded bg-surface-3 px-1.5 text-xs font-black tabular-nums">{Number(l.rating).toFixed(1)}</span>}
    </li>
  );
  if (!lineup.length) return <p className="text-sm text-muted">{dict.match.noLineup}</p>;
  return (
    <div>
      <h4 className="mb-1 text-xs font-black tracking-wider text-muted uppercase">{dict.match.starters}</h4>
      <ul className="mb-4">{starters.map(row)}</ul>
      {subs.length > 0 && (
        <>
          <h4 className="mb-1 text-xs font-black tracking-wider text-muted uppercase">{dict.match.substitutes}</h4>
          <ul className="mb-4">{subs.map(row)}</ul>
        </>
      )}
      {coach && (
        <p className="text-sm">
          <span className="text-muted">{dict.match.coach}: </span>
          <b>{coach}</b>
        </p>
      )}
    </div>
  );
}
