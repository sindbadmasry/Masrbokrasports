"use server";

import { randomUUID } from "node:crypto";
import { getAdminSession } from "@/lib/auth/session";
import { getServerClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/security";
import { sniffType } from "@/lib/admin/file-type";

const MAX_BYTES = 10 * 1024 * 1024;
const UPLOAD_PERMISSIONS = [
  "media.manage", "news.manage", "players.manage", "staff.manage", "matches.manage", "competitions.manage",
  "sponsors.manage", "history.manage", "academy.manage", "pages.manage", "settings.manage",
];

export type UploadResult = { ok: true; url: string; path: string; mime: string } | { ok: false; error: string };

export async function uploadMediaAction(formData: FormData): Promise<UploadResult> {
  const session = await getAdminSession();
  if (!session || !UPLOAD_PERMISSIONS.some((p) => session.permissions.has(p))) return { ok: false, error: "ليست لديك صلاحية رفع الملفات" };
  if (!(await rateLimit(`upload:${session.userId}`, 60, 600))) return { ok: false, error: "عدد كبير من عمليات الرفع. انتظر قليلًا." };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "لم يتم اختيار ملف" };
  if (file.size > MAX_BYTES) return { ok: false, error: "الحد الأقصى لحجم الملف 10 ميجابايت" };

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffType(bytes);
  if (!type) return { ok: false, error: "نوع الملف غير مدعوم (JPG, PNG, WebP, AVIF, GIF, MP4, WebM)" };

  const folderRaw = String(formData.get("folder") ?? "general");
  const folder = /^[a-z0-9-]{1,30}$/.test(folderRaw) ? folderRaw : "general";
  const now = new Date();
  const path = `${folder}/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomUUID()}.${type.ext}`;

  const supabase = await getServerClient();
  const { error } = await supabase.storage.from("media").upload(path, bytes, { contentType: type.mime, cacheControl: "31536000", upsert: false });
  if (error) {
    console.error("[upload]", error);
    return { ok: false, error: "تعذر رفع الملف" };
  }
  const { data } = supabase.storage.from("media").getPublicUrl(path);
  return { ok: true, url: data.publicUrl, path, mime: type.mime };
}
