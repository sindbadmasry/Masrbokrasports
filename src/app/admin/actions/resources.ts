"use server";

import { revalidatePath } from "next/cache";
import { getResource, type ResourceDef } from "@/lib/admin/resources";
import { buildResourceSchema } from "@/lib/admin/schema";
import { revalidatePublicSite } from "@/lib/admin/revalidate";
import { PermissionError, requireActionPermission } from "@/lib/auth/session";
import { getServerClient } from "@/lib/supabase/server";
import { sanitizeRichText } from "@/lib/sanitize";
import { slugify, uniqueSuffix } from "@/lib/utils";

export type AdminResult<T = unknown> =
  | { ok: true; id?: string; data?: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

const ERR = {
  forbidden: "ليست لديك صلاحية لتنفيذ هذا الإجراء",
  notFound: "العنصر غير موجود",
  invalid: "يرجى مراجعة الحقول المظللة",
  duplicate: "هذه القيمة مستخدمة بالفعل",
  server: "تعذر الحفظ. حاول مرة أخرى.",
  fk: "لا يمكن الحذف لارتباط هذا العنصر ببيانات أخرى",
};

type Db = Awaited<ReturnType<typeof getServerClient>>;
// Generic table access: the table name comes from the trusted resource registry, never from user input.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const table = (db: Db, name: string) => (db as any).from(name);

function pgError(error: { code?: string; message?: string; details?: string } | null): AdminResult | null {
  if (!error) return null;
  if (error.code === "23505") {
    const field = /\((\w+)\)/.exec(error.details ?? "")?.[1];
    return { ok: false, error: ERR.duplicate, fieldErrors: field ? { [field]: ERR.duplicate } : undefined };
  }
  if (error.code === "23503") return { ok: false, error: ERR.fk };
  if (error.code === "42501") return { ok: false, error: ERR.forbidden };
  if (error.code === "23514") return { ok: false, error: `${ERR.invalid} (${error.message})` };
  console.error("[admin] db error", error);
  return { ok: false, error: ERR.server };
}

async function guard(resource: ResourceDef | undefined) {
  if (!resource) throw new PermissionError("unknown resource");
  return requireActionPermission(resource.permission);
}

async function buildSlug(db: Db, resource: ResourceDef, values: Record<string, unknown>) {
  const slugField = resource.fields.find((f) => f.type === "slug");
  if (!slugField || values[slugField.name]) return;
  let base = "";
  if (resource.key === "matches") {
    const { data: teams } = await db.from("teams").select("id, name_en, short_name").in("id", [values.home_team_id, values.away_team_id] as string[]);
    const name = (id: unknown) => {
      const t = teams?.find((x) => x.id === id);
      return t?.short_name || t?.name_en || "team";
    };
    const date = typeof values.kickoff_at === "string" ? values.kickoff_at.slice(0, 10) : "";
    base = slugify(`${name(values.home_team_id)}-vs-${name(values.away_team_id)}-${date}`);
  } else {
    const from = slugField.from ? (values[slugField.from] as string | null) : null;
    const fallback = from || (slugField.from ? (values[slugField.from.replace(/_en$/, "_ar")] as string | null) : null);
    base = fallback ? slugify(fallback) : `${resource.key}-${uniqueSuffix()}`;
  }
  // Ensure uniqueness
  const { data: clash } = await table(db, resource.table).select("id").eq(slugField.name, base).maybeSingle();
  values[slugField.name] = clash ? `${base}-${uniqueSuffix()}` : base;
}

export async function saveResourceAction(key: string, id: string | null, input: Record<string, unknown>): Promise<AdminResult> {
  const resource = getResource(key);
  try {
    await guard(resource);
  } catch {
    return { ok: false, error: ERR.forbidden };
  }
  if (!resource || (id ? resource.canEdit === false : resource.canCreate === false)) return { ok: false, error: ERR.forbidden };

  const parsed = buildResourceSchema(resource).safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0] ?? "");
      if (k && !fieldErrors[k]) fieldErrors[k] = issue.message;
    }
    return { ok: false, error: ERR.invalid, fieldErrors };
  }

  const values = { ...(parsed.data as Record<string, unknown>) };
  const db = await getServerClient();

  // Non-column fields
  const tagsField = resource.fields.find((f) => f.type === "tags");
  const tagIds = tagsField ? (values[tagsField.name] as string[]) : null;
  if (tagsField) delete values[tagsField.name];

  for (const f of resource.fields) {
    if (f.type === "richtext" && typeof values[f.name] === "string") values[f.name] = sanitizeRichText(values[f.name] as string) || null;
  }

  // Resource-specific rules
  if (resource.key === "news" && values.status === "published" && !values.published_at) values.published_at = new Date().toISOString();
  if (resource.key === "matches" && values.home_team_id === values.away_team_id) {
    return { ok: false, error: ERR.invalid, fieldErrors: { away_team_id: "لا يمكن أن يواجه الفريق نفسه" } };
  }
  if (resource.key === "matches" && values.status === "full_time" && (values.home_score === null || values.away_score === null)) {
    return { ok: false, error: ERR.invalid, fieldErrors: { home_score: "أدخل النتيجة قبل إنهاء المباراة" } };
  }
  if (resource.key === "seasons" && values.start_date && values.end_date && String(values.end_date) <= String(values.start_date)) {
    return { ok: false, error: ERR.invalid, fieldErrors: { end_date: "يجب أن تكون النهاية بعد البداية" } };
  }
  if (resource.key === "training-sessions" && values.starts_at && values.ends_at && Date.parse(String(values.ends_at)) <= Date.parse(String(values.starts_at))) {
    return { ok: false, error: ERR.invalid, fieldErrors: { ends_at: "يجب أن تكون النهاية بعد البداية" } };
  }
  if (resource.key === "polls" && !values.opens_at) values.opens_at = new Date().toISOString();
  if (resource.key === "notifications" && !values.published_at) values.published_at = new Date().toISOString();
  if (resource.key === "comments") {
    const session = await requireActionPermission("comments.moderate");
    values.moderated_at = new Date().toISOString();
    values.moderated_by = session.userId;
  }
  const makeCurrentSeason = resource.key === "seasons" && values.is_current === true;
  if (makeCurrentSeason) delete values.is_current;

  await buildSlug(db, resource, values);

  let recordId = id;
  if (id) {
    const { data, error } = await table(db, resource.table).update(values).eq("id", id).select("id").maybeSingle();
    const err = pgError(error);
    if (err) return err;
    if (!data) return { ok: false, error: ERR.notFound };
  } else {
    const { data, error } = await table(db, resource.table).insert(values).select("id").single();
    const err = pgError(error);
    if (err) return err;
    recordId = data.id as string;
  }

  if (tagIds && recordId) {
    const { error } = await db.rpc("set_news_tags", { p_news_id: recordId, p_tag_ids: tagIds });
    const err = pgError(error);
    if (err) return err;
  }
  if (makeCurrentSeason && recordId) {
    const { error } = await db.rpc("set_current_season", { p_season_id: recordId });
    const err = pgError(error);
    if (err) return err;
  }

  revalidatePublicSite();
  revalidatePath(`/admin/${resource.key}`);
  return { ok: true, id: recordId ?? undefined };
}

export async function deleteResourceAction(key: string, id: string): Promise<AdminResult> {
  const resource = getResource(key);
  try {
    await guard(resource);
  } catch {
    return { ok: false, error: ERR.forbidden };
  }
  if (!resource || resource.canDelete === false) return { ok: false, error: ERR.forbidden };
  const db = await getServerClient();

  if (resource.key === "teams") {
    const { data } = await db.from("teams").select("is_own_club").eq("id", id).maybeSingle();
    if (data?.is_own_club) return { ok: false, error: "لا يمكن حذف فريق النادي. عدّل بياناته من الإعدادات." };
  }

  const query = resource.softDelete
    ? table(db, resource.table).update({ deleted_at: new Date().toISOString() }).eq("id", id).select("id")
    : table(db, resource.table).delete().eq("id", id).select("id");
  const { data, error } = await query;
  const err = pgError(error);
  if (err) return err;
  if (!data?.length) return { ok: false, error: ERR.notFound };

  revalidatePublicSite();
  revalidatePath(`/admin/${resource.key}`);
  return { ok: true };
}

export async function quickActionResourceAction(key: string, id: string, actionIndex: number): Promise<AdminResult> {
  const resource = getResource(key);
  try {
    await guard(resource);
  } catch {
    return { ok: false, error: ERR.forbidden };
  }
  const action = resource?.quickActions?.[actionIndex];
  if (!resource || !action) return { ok: false, error: ERR.forbidden };
  const values: Record<string, unknown> = { ...action.set };
  if (resource.key === "comments") {
    const session = await requireActionPermission("comments.moderate");
    values.moderated_at = new Date().toISOString();
    values.moderated_by = session.userId;
  }
  const db = await getServerClient();
  const { data, error } = await table(db, resource.table).update(values).eq("id", id).select("id");
  const err = pgError(error);
  if (err) return err;
  if (!data?.length) return { ok: false, error: ERR.notFound };
  revalidatePublicSite();
  revalidatePath(`/admin/${resource.key}`);
  return { ok: true };
}
