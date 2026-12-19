import { getServerClient } from "@/lib/supabase/server";
import { PollOptionsEditor } from "./poll-options-editor";

export async function PollOptionsManager({ pollId }: { pollId: string }) {
  const db = await getServerClient();
  const [{ data: options }, { data: votes }, { data: players }] = await Promise.all([
    db.from("poll_options").select("id, label_ar, label_en, player_id, sort_order").eq("poll_id", pollId).order("sort_order"),
    db.from("poll_votes").select("option_id").eq("poll_id", pollId),
    db.from("players").select("id, full_name_ar, shirt_number").is("deleted_at", null).order("shirt_number"),
  ]);
  const counts = new Map<string, number>();
  for (const v of votes ?? []) counts.set(v.option_id, (counts.get(v.option_id) ?? 0) + 1);
  return (
    <PollOptionsEditor
      pollId={pollId}
      options={(options ?? []).map((o) => ({ ...o, label_ar: o.label_ar ?? "", label_en: o.label_en ?? "", player_id: o.player_id ?? "", votes: counts.get(o.id) ?? 0 }))}
      players={(players ?? []).map((p) => ({ id: p.id, label: `${p.shirt_number ?? "-"} · ${p.full_name_ar}` }))}
      totalVotes={votes?.length ?? 0}
    />
  );
}
