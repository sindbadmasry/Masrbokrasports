import "server-only";
import { getServerClient } from "@/lib/supabase/server";
import type { Option, ResourceDef } from "./resources";

type Db = Awaited<ReturnType<typeof getServerClient>>;
// Table names come from the static resource registry.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const table = (db: Db, name: string) => (db as any).from(name);

export const PAGE_SIZE = 25;

export async function listResource(
  resource: ResourceDef,
  opts: { q?: string; filters?: Record<string, string | undefined>; page?: number; demo?: string },
) {
  const db = await getServerClient();
  const page = Math.max(1, opts.page ?? 1);
  let query = table(db, resource.table).select(resource.select, { count: "exact" });
  if (resource.softDelete) query = query.is("deleted_at", null);
  const q = (opts.q ?? "").replace(/[%_,()*\\]/g, " ").trim().slice(0, 80);
  if (q && resource.searchColumns.length) query = query.or(resource.searchColumns.map((c) => `${c}.ilike.%${q}%`).join(","));
  for (const f of resource.filters ?? []) {
    const v = opts.filters?.[f.name];
    if (v && f.options.some((o) => o.value === v)) query = query.eq(f.name, v);
  }
  if (resource.hasDemoFlag && (opts.demo === "1" || opts.demo === "0")) query = query.eq("is_demo", opts.demo === "1");
  query = query.order(resource.orderBy.column, { ascending: resource.orderBy.ascending, nullsFirst: false });
  if (resource.orderBy.column !== "created_at" && resource.key !== "seasons" && !["subscribers"].includes(resource.key)) {
    query = query.order("id", { ascending: true });
  }
  const { data, count, error } = await query.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error) throw new Error(error.message);
  return { rows: (data ?? []) as Record<string, unknown>[], total: count ?? 0, page };
}

export async function getRecord(resource: ResourceDef, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = await getServerClient();
  let query = table(db, resource.table).select("*").eq("id", id);
  if (resource.softDelete) query = query.is("deleted_at", null);
  const { data } = await query.maybeSingle();
  return (data as Record<string, unknown> | null) ?? null;
}

/** Options for every relation (and tags) field of a resource. */
export async function loadRelationOptions(resource: ResourceDef): Promise<Record<string, Option[]>> {
  const db = await getServerClient();
  const out: Record<string, Option[]> = {};
  await Promise.all(
    resource.fields.map(async (f) => {
      if (f.type === "tags") {
        const { data } = await db.from("news_tags").select("id, name_ar").order("name_ar");
        out[f.name] = (data ?? []).map((r) => ({ value: r.id, label: r.name_ar }));
        return;
      }
      if (f.type !== "relation" || !f.relation) return;
      const rel = f.relation;
      let query = table(db, rel.table).select(`id, ${rel.label}`);
      if (rel.softDelete) query = query.is("deleted_at", null);
      query = query.order(rel.orderBy ?? rel.label, { ascending: !rel.orderBy || rel.table !== "matches" }).limit(rel.table === "matches" || rel.table === "news" ? 300 : 1000);
      const { data } = await query;
      let rows = (data ?? []) as Record<string, string>[];
      if (rel.table === "matches") {
        // Human readable label: date + teams
        const ids = rows.map((r) => r.id);
        const { data: m } = await db
          .from("matches")
          .select("id, kickoff_at, home:teams!matches_home_team_id_fkey(name_ar), away:teams!matches_away_team_id_fkey(name_ar)")
          .in("id", ids)
          .order("kickoff_at", { ascending: false });
        rows = (m ?? []).map((x) => ({
          id: x.id,
          slug: `${x.kickoff_at.slice(0, 10)} — ${x.home?.name_ar ?? ""} × ${x.away?.name_ar ?? ""}`,
        }));
      }
      out[f.name] = rows.map((r) => ({ value: r.id, label: String(r[rel.label] ?? r.id) }));
    }),
  );
  return out;
}

export async function getNewsTagIds(newsId: string) {
  const db = await getServerClient();
  const { data } = await db.from("news_tag_map").select("tag_id").eq("news_id", newsId);
  return (data ?? []).map((r) => r.tag_id);
}
