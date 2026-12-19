import Link from "next/link";
import type { Tables } from "@/types/database";
import type { Dictionary } from "@/lib/i18n";
import { pick, type Locale } from "@/lib/i18n/config";
import { AppImage } from "@/components/ui/app-image";
import { cn } from "@/lib/utils";

type PlayerLite = Pick<Tables<"players">, "slug" | "full_name_ar" | "full_name_en" | "short_name_ar" | "short_name_en" | "photo_url" | "shirt_number" | "position" | "status">;

export function PlayerCard({
  player,
  locale,
  dict,
  stats,
}: {
  player: PlayerLite;
  locale: Locale;
  dict: Dictionary;
  stats?: { label: string; value: string | number }[];
}) {
  const name = pick(player, "full_name", locale);
  return (
    <Link
      href={`/${locale}/team/players/${player.slug}`}
      className="group relative block overflow-hidden rounded-2xl border border-line bg-gradient-to-b from-surface-2 to-surface transition hover:-translate-y-1 hover:border-brand/60"
    >
      <div className="relative aspect-[4/5] overflow-hidden">
        <span className="pointer-events-none absolute -end-2 top-0 z-10 text-[6.5rem] leading-none font-black text-white/[0.07] select-none" aria-hidden>
          {player.shirt_number ?? ""}
        </span>
        {player.photo_url ? (
          <AppImage
            src={player.photo_url}
            alt={name}
            fill
            sizes="(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw"
            className="object-cover object-top transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-brand/30 to-surface" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-transparent" />
        {player.status !== "active" && (
          <span
            className={cn(
              "absolute start-3 top-3 rounded-md px-2 py-0.5 text-[11px] font-black",
              player.status === "injured" ? "bg-danger text-white" : "bg-warning text-black",
            )}
          >
            {dict.team.status[player.status]}
          </span>
        )}
      </div>
      <div className="relative -mt-12 p-4">
        <div className="flex items-end gap-3">
          <span className="text-4xl leading-none font-black text-brand tabular-nums">{player.shirt_number ?? "–"}</span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-muted">{dict.team.position[player.position]}</p>
            <h3 className="truncate text-lg font-black group-hover:text-accent">{name}</h3>
          </div>
        </div>
        {stats && stats.length > 0 && (
          <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-3 text-center">
            {stats.map((s) => (
              <div key={s.label}>
                <dd className="text-lg font-black tabular-nums">{s.value}</dd>
                <dt className="text-[11px] text-muted">{s.label}</dt>
              </div>
            ))}
          </dl>
        )}
      </div>
    </Link>
  );
}
