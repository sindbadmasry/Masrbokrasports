"use server";

import { redirect } from "next/navigation";
import { getServerClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/security";
import { z } from "zod";

const loginSchema = z.object({ email: z.email().max(200), password: z.string().min(6).max(200) });

export async function loginAction(input: { email: string; password: string }): Promise<{ ok: boolean; error?: string }> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "أدخل بريدًا إلكترونيًا وكلمة مرور صحيحين" };
  if (!(await rateLimit("admin-login", 10, 600))) return { ok: false, error: "محاولات كثيرة. حاول بعد 10 دقائق." };

  const supabase = await getServerClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return { ok: false, error: "بيانات الدخول غير صحيحة" };

  const { data: profile } = await supabase.from("profiles").select("is_active, role_key").eq("id", data.user.id).maybeSingle();
  if (!profile?.is_active || !profile.role_key) {
    await supabase.auth.signOut();
    return { ok: false, error: "هذا الحساب لا يملك صلاحية الدخول إلى لوحة التحكم" };
  }
  await supabase.from("profiles").update({ last_sign_in_at: new Date().toISOString() }).eq("id", data.user.id);
  return { ok: true };
}

export async function logoutAction() {
  const supabase = await getServerClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
