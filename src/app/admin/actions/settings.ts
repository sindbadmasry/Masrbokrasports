"use server";

import { revalidatePath } from "next/cache";
import { requireActionPermission } from "@/lib/auth/session";
import { getServerClient } from "@/lib/supabase/server";
import { revalidatePublicSite } from "@/lib/admin/revalidate";
import { normalizeOrderedKeys, settingsSchemas, HOME_SECTION_KEYS, NAV_KEYS, type SettingsKey } from "@/lib/settings/schema";
import type { Json } from "@/types/database";
import type { AdminResult } from "./resources";

const KEYS = Object.keys(settingsSchemas) as SettingsKey[];

export async function saveSettingsAction(key: string, value: unknown): Promise<AdminResult> {
  let session;
  try {
    session = await requireActionPermission("settings.manage");
  } catch {
    return { ok: false, error: "ليست لديك صلاحية تعديل الإعدادات" };
  }
  if (!KEYS.includes(key as SettingsKey)) return { ok: false, error: "قسم غير معروف" };
  const parsed = settingsSchemas[key as SettingsKey].safeParse(value);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0] ?? "");
      if (k && !fieldErrors[k]) fieldErrors[k] = "قيمة غير صالحة";
    }
    return { ok: false, error: "يرجى مراجعة الحقول", fieldErrors };
  }
  const data = parsed.data as Record<string, unknown>;
  if (key === "navigation") {
    const items = normalizeOrderedKeys(data.items as { key: (typeof NAV_KEYS)[number]; visible: boolean }[], NAV_KEYS, (k) => ({ key: k, visible: true }));
    if (!items.some((i) => i.visible)) return { ok: false, error: "يجب إظهار عنصر واحد على الأقل في القائمة" };
    data.items = items;
  }
  if (key === "homepage") {
    data.sections = normalizeOrderedKeys(data.sections as { key: (typeof HOME_SECTION_KEYS)[number]; visible: boolean }[], HOME_SECTION_KEYS, (k) => ({ key: k, visible: true }));
  }

  const db = await getServerClient();
  const { error } = await db.from("site_settings").upsert({ key, value: data as NonNullable<Json>, updated_by: session.userId }, { onConflict: "key" });
  if (error) {
    console.error("[settings]", error);
    return { ok: false, error: "تعذر حفظ الإعدادات" };
  }

  // Keep our club's team row (used in fixtures, standings, lineups) in sync with the identity.
  if (key === "identity") {
    const id = data as { name_ar: string; name_en: string; short_name: string; logo_url: string; founded_year: number | null };
    const { error: teamError } = await db
      .from("teams")
      .update({ name_ar: id.name_ar, name_en: id.name_en, short_name: id.short_name || null, logo_url: id.logo_url || null, founded_year: id.founded_year })
      .eq("is_own_club", true);
    if (teamError) console.error("[settings] team sync", teamError);
  }

  revalidatePublicSite();
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function purgeDemoDataAction(confirmation: string): Promise<AdminResult<Record<string, number>>> {
  try {
    await requireActionPermission("settings.manage");
  } catch {
    return { ok: false, error: "ليست لديك صلاحية" };
  }
  if (confirmation !== "حذف البيانات التجريبية") return { ok: false, error: "عبارة التأكيد غير مطابقة" };
  const db = await getServerClient();
  const { data, error } = await db.rpc("purge_demo_data");
  if (error) {
    console.error("[purge]", error);
    return { ok: false, error: "تعذر حذف البيانات التجريبية" };
  }
  revalidatePublicSite();
  revalidatePath("/admin", "layout");
  return { ok: true, data: data as Record<string, number> };
}
