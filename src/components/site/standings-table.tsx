import type { StandingWithTeam } from "@/lib/data/competitions";
import type { Dictionary } from "@/lib/i18n";
import { pick, type Locale } from "@/lib/i18n/config";
import { TeamCrest } from "@/components/ui/team-crest";
import { FormBadges } from "./match-card";
import { cn } from "@/lib/utils";

export function StandingsTable({
  rows,
  locale,
  dict,
  compact = false,
  caption,
}: {
  rows: StandingWithTeam[];
  locale: Locale;
  dict: Dictionary;
  compact?: boolean;
  caption?: string;
}) {
  const t = dict.table;
  const groups = [...new Set(rows.map((r) => r.group_name ?? ""))];
  return (
    <div className="space-y-6">
      {groups.map((g) => (
        <div key={g} className="overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full min-w-[520px] text-sm">
            {(caption || g) && <caption className="px-4 pt-3 text-start text-sm font-black">{g || caption}</caption>}
            <thead>
              <tr className="border-b border-line text-xs text-muted">
                <th scope="col" className="px-3 py-3 text-start">{t.pos}</th>
                <th scope="col" className="px-3 py-3 text-start">{t.team}</th>
                <th scope="col" className="px-2 py-3">{t.p}</th>
                <th scope="col" className="px-2 py-3">{t.w}</th>
                <th scope="col" className="px-2 py-3">{t.d}</th>
                <th scope="col" className="px-2 py-3">{t.l}</th>
                {!compact && <th scope="col" className="px-2 py-3">{t.gf}</th>}
                {!compact && <th scope="col" className="px-2 py-3">{t.ga}</th>}
                <th scope="col" className="px-2 py-3">{t.gd}</th>
                <th scope="col" className="px-3 py-3">{t.pts}</th>
                {!compact && <th scope="col" className="hidden px-3 py-3 md:table-cell">{t.form}</th>}
              </tr>
            </thead>
            <tbody>
              {rows
                .filter((r) => (r.group_name ?? "") === g)
                .map((r) => (
                  <tr
                    key={r.team_id}
                    className={cn(
                      "border-b border-line/60 last:border-0",
                      r.team.is_own_club && "bg-brand-soft",
                    )}
                  >
                    <td className="px-3 py-2.5 font-black tabular-nums">
                      <span className={cn("inline-grid h-6 w-6 place-items-center rounded-md", r.position <= 1 && "bg-accent text-black")}>
                        {r.position}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="flex items-center gap-2 font-bold">
                        <TeamCrest name={pick(r.team, "name", locale)} logoUrl={r.team.logo_url} shortName={r.team.short_name} size={24} />
                        <span className="truncate">{pick(r.team, "name", locale)}</span>
                        {r.points_adjustment !== 0 && (
                          <span className="text-[10px] text-warning" title={t.adjusted}>
                            ({r.points_adjustment > 0 ? "+" : ""}
                            {r.points_adjustment})
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="px-2 py-2.5 text-center tabular-nums">{r.played}</td>
                    <td className="px-2 py-2.5 text-center tabular-nums">{r.won}</td>
                    <td className="px-2 py-2.5 text-center tabular-nums">{r.drawn}</td>
                    <td className="px-2 py-2.5 text-center tabular-nums">{r.lost}</td>
                    {!compact && <td className="px-2 py-2.5 text-center tabular-nums">{r.goals_for}</td>}
                    {!compact && <td className="px-2 py-2.5 text-center tabular-nums">{r.goals_against}</td>}
                    <td className="px-2 py-2.5 text-center tabular-nums" dir="ltr">
                      {r.goal_difference > 0 ? `+${r.goal_difference}` : r.goal_difference}
                    </td>
                    <td className="px-3 py-2.5 text-center font-black tabular-nums">{r.points}</td>
                    {!compact && (
                      <td className="hidden px-3 py-2.5 md:table-cell">
                        <FormBadges form={r.form} />
                      </td>
                    )}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
