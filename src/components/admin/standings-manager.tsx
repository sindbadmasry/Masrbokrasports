import { getServerClient } from "@/lib/supabase/server";
import { StandingsEditor } from "./standings-editor";

export async function StandingsManager({ competitionId }: { competitionId: string }) {
  const db = await getServerClient();
  const [{ data: rows }, { data: teams }, { data: comp }] = await Promise.all([
    db.from("standings").select("team_id, group_name, points_adjustment, adjustment_note, team:teams(name_ar)").eq("competition_id", competitionId),
    db.from("teams").select("id, name_ar").is("deleted_at", null).order("name_ar"),
    db.from("competitions").select("slug").eq("id", competitionId).maybeSingle(),
  ]);
  return (
    <StandingsEditor
      competitionId={competitionId}
      publicHref={comp ? `/ar/competitions/${comp.slug}` : null}
      rows={(rows ?? []).map((r) => ({
        team_id: r.team_id,
        name: r.team?.name_ar ?? "",
        group_name: r.group_name ?? "",
        points_adjustment: r.points_adjustment,
        adjustment_note: r.adjustment_note ?? "",
      }))}
      teams={(teams ?? []).map((t) => ({ id: t.id, name: t.name_ar }))}
    />
  );
}
