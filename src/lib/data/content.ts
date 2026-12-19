import "server-only";
import { cache } from "react";
import { getPublicClient } from "@/lib/supabase/public";
import type { Enums } from "@/types/database";

export async function listMedia(opts: { type?: "image" | "video"; category?: Enums<"media_category">; seasonId?: string; matchId?: string; playerId?: string; page?: number; pageSize?: number } = {}) {
  const pageSize = opts.pageSize ?? 24;
  const page = Math.max(1, opts.page ?? 1);
  let q = getPublicClient().from("media").select("*", { count: "exact" }).is("deleted_at", null);
  if (opts.type) q = q.eq("type", opts.type);
  if (opts.category) q = q.eq("category", opts.category);
  if (opts.seasonId) q = q.eq("season_id", opts.seasonId);
  if (opts.matchId) q = q.eq("match_id", opts.matchId);
  if (opts.playerId) q = q.eq("player_id", opts.playerId);
  const from = (page - 1) * pageSize;
  const { data, count } = await q
    .order("is_featured", { ascending: false })
    .order("taken_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .range(from, from + pageSize - 1);
  return { items: data ?? [], total: count ?? 0, page, pageSize };
}

export const getSponsors = cache(async () => {
  const { data } = await getPublicClient().from("sponsors").select("*").is("deleted_at", null).eq("is_active", true).order("sort_order");
  return data ?? [];
});

export const getFooterPages = cache(async () => {
  const { data } = await getPublicClient()
    .from("pages")
    .select("slug, title_ar, title_en")
    .is("deleted_at", null)
    .eq("is_published", true)
    .eq("show_in_footer", true)
    .order("sort_order");
  return data ?? [];
});

export const getPageBySlug = cache(async (slug: string) => {
  const { data } = await getPublicClient().from("pages").select("*").eq("slug", slug).is("deleted_at", null).eq("is_published", true).maybeSingle();
  return data;
});

export async function getHistory() {
  const supabase = getPublicClient();
  const [milestones, trophies, legends] = await Promise.all([
    supabase.from("history_milestones").select("*").is("deleted_at", null).order("year").order("sort_order"),
    supabase.from("trophies").select("*").is("deleted_at", null).order("sort_order"),
    supabase.from("legends").select("*").is("deleted_at", null).order("sort_order"),
  ]);
  return { milestones: milestones.data ?? [], trophies: trophies.data ?? [], legends: legends.data ?? [] };
}

export async function getAcademy() {
  const supabase = getPublicClient();
  const now = new Date();
  const in14 = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 14);
  const [groups, programs, sessions] = await Promise.all([
    supabase.from("academy_groups").select("*, coach:staff(id, slug, full_name_ar, full_name_en)").is("deleted_at", null).order("sort_order"),
    supabase.from("training_programs").select("*").is("deleted_at", null).order("sort_order"),
    supabase
      .from("training_sessions")
      .select("*, group:academy_groups(name_ar, name_en)")
      .is("deleted_at", null)
      .gte("ends_at", now.toISOString())
      .lte("starts_at", in14.toISOString())
      .order("starts_at"),
  ]);
  return { groups: groups.data ?? [], programs: programs.data ?? [], sessions: sessions.data ?? [] };
}

/** Active poll (optionally for a given match) with its options and aggregated results. */
export async function getActivePoll(opts: { pollId?: string; matchId?: string } = {}) {
  const supabase = getPublicClient();
  let q = supabase
    .from("polls")
    .select("*, options:poll_options(id, label_ar, label_en, sort_order, player:players(id, slug, short_name_ar, short_name_en, full_name_ar, full_name_en, photo_url, shirt_number))")
    .is("deleted_at", null)
    .eq("is_active", true)
    .lte("opens_at", new Date().toISOString());
  if (opts.pollId) q = q.eq("id", opts.pollId);
  else if (opts.matchId) q = q.eq("match_id", opts.matchId);
  const { data: poll } = await q.order("opens_at", { ascending: false }).limit(1).maybeSingle();
  if (!poll) return null;
  const { data: results } = await supabase.rpc("poll_results", { p_poll_id: poll.id });
  const votes = new Map((results ?? []).map((r) => [r.option_id, Number(r.votes)]));
  const options = [...(poll.options ?? [])].sort((a, b) => a.sort_order - b.sort_order).map((o) => ({ ...o, votes: votes.get(o.id) ?? 0 }));
  const closed = !!poll.closes_at && new Date(poll.closes_at) < new Date();
  return { ...poll, options, closed, total: options.reduce((s, o) => s + o.votes, 0) };
}

export type ActivePoll = NonNullable<Awaited<ReturnType<typeof getActivePoll>>>;

export async function getNotifications(limit = 12) {
  const { data } = await getPublicClient()
    .from("notifications")
    .select("id, type, title_ar, title_en, body_ar, body_en, link, published_at")
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false })
    .limit(limit);
  return data ?? [];
}
