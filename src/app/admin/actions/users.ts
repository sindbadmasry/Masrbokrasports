"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireActionPermission } from "@/lib/auth/session";
import { getServerClient } from "@/lib/supabase/server";
import { getServiceClient } from "@/lib/supabase/service";
import { PERMISSIONS, ROLES } from "@/lib/auth/permissions";
import type { AdminResult } from "./resources";

const DENIED = { ok: false as const, error: "ليست لديك صلاحية إدارة المستخدمين" };
const passwordSchema = z
  .string()
  .min(10, "كلمة المرور 10 أحرف على الأقل")
  .max(72)
  .refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), "يجب أن تحتوي كلمة المرور على حروف وأرقام");

const createSchema = z.object({
  email: z.email("بريد غير صالح").max(200),
  full_name: z.string().trim().max(120).optional(),
  role_key: z.enum(ROLES),
  password: passwordSchema,
});

async function guard() {
  try {
    return await requireActionPermission("users.manage");
  } catch {
    return null;
  }
}

export async function createUserAction(input: z.input<typeof createSchema>): Promise<AdminResult> {
  if (!(await guard())) return DENIED;
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" };
  const { email, full_name, role_key, password } = parsed.data;

  // Creating auth users requires the service role; the permission check above is the gate.
  const service = getServiceClient();
  const { data, error } = await service.auth.admin.createUser({ email: email.toLowerCase(), password, email_confirm: true, user_metadata: { full_name } });
  if (error || !data.user) {
    const exists = /already|registered|exists/i.test(error?.message ?? "");
    return { ok: false, error: exists ? "يوجد حساب بهذا البريد بالفعل" : "تعذر إنشاء الحساب" };
  }
  const db = await getServerClient();
  const { error: e2 } = await db.from("profiles").update({ role_key, is_active: true, full_name: full_name || null }).eq("id", data.user.id);
  if (e2) {
    console.error("[users] role assign", e2);
    return { ok: false, error: "أُنشئ الحساب لكن تعذر تعيين الدور. عدّله من القائمة." };
  }
  revalidatePath("/admin/users");
  return { ok: true, id: data.user.id };
}

export async function updateUserAction(userId: string, input: { role_key: string | null; is_active: boolean; full_name?: string }): Promise<AdminResult> {
  const session = await guard();
  if (!session) return DENIED;
  const parsed = z
    .object({ role_key: z.enum(ROLES).nullable(), is_active: z.boolean(), full_name: z.string().trim().max(120).optional() })
    .safeParse(input);
  if (!parsed.success || !z.uuid().safeParse(userId).success) return { ok: false, error: "بيانات غير صالحة" };
  if (userId === session.userId && (parsed.data.role_key !== session.roleKey || !parsed.data.is_active)) {
    return { ok: false, error: "لا يمكنك تغيير دورك أو تعطيل حسابك بنفسك" };
  }
  const db = await getServerClient();
  const { data, error } = await db.from("profiles").update(parsed.data).eq("id", userId).select("id");
  if (error) {
    return { ok: false, error: /super admin/i.test(error.message) ? "يجب الإبقاء على مدير نظام واحد نشط على الأقل" : "تعذر الحفظ" };
  }
  if (!data?.length) return { ok: false, error: "المستخدم غير موجود" };
  revalidatePath("/admin/users");
  return { ok: true };
}

export async function setUserPasswordAction(userId: string, password: string): Promise<AdminResult> {
  if (!(await guard())) return DENIED;
  const parsed = passwordSchema.safeParse(password);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "كلمة مرور غير صالحة" };
  const { error } = await getServiceClient().auth.admin.updateUserById(userId, { password: parsed.data });
  return error ? { ok: false, error: "تعذر تغيير كلمة المرور" } : { ok: true };
}

export async function toggleRolePermissionAction(roleKey: string, permission: string, enabled: boolean): Promise<AdminResult> {
  if (!(await guard())) return DENIED;
  if (!(ROLES as readonly string[]).includes(roleKey) || !(PERMISSIONS as readonly string[]).includes(permission)) return { ok: false, error: "قيم غير صالحة" };
  if (roleKey === "super_admin") return { ok: false, error: "صلاحيات مدير النظام ثابتة (كل الصلاحيات)" };
  const db = await getServerClient();
  const { error } = enabled
    ? await db.from("role_permissions").upsert({ role_key: roleKey, permission_key: permission }, { onConflict: "role_key,permission_key", ignoreDuplicates: true })
    : await db.from("role_permissions").delete().eq("role_key", roleKey).eq("permission_key", permission);
  if (error) return { ok: false, error: "تعذر الحفظ" };
  revalidatePath("/admin", "layout");
  return { ok: true };
}
