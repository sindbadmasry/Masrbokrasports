import type { Metadata } from "next";
import { requirePagePermission } from "@/lib/auth/session";
import { getServerClient } from "@/lib/supabase/server";
import { AdminHeader, Panel } from "@/components/admin/ui";
import { CreateUserForm, PermissionMatrix, UsersTable } from "@/components/admin/users-editor";

export const metadata: Metadata = { title: "المستخدمون والصلاحيات" };

export default async function UsersPage() {
  const session = await requirePagePermission("users.manage");
  const db = await getServerClient();
  const [{ data: users }, { data: roles }, { data: perms }, { data: rp }] = await Promise.all([
    db.from("profiles").select("id, email, full_name, role_key, is_active, last_sign_in_at, created_at").order("created_at"),
    db.from("roles").select("key, name_ar, description").order("created_at"),
    db.from("permissions").select("key, description").order("key"),
    db.from("role_permissions").select("role_key, permission_key"),
  ]);
  const roleOptions = (roles ?? []).map((r) => ({ value: r.key, label: r.name_ar }));
  return (
    <>
      <AdminHeader title="المستخدمون والصلاحيات" description="أنشئ حسابات فريق العمل وحدد دور كل عضو. كل عملية مسجلة في سجل العمليات." />
      <div className="space-y-6">
        <Panel title="إضافة مستخدم">
          <CreateUserForm roles={roleOptions} />
        </Panel>
        <Panel title="الحسابات">
          <UsersTable users={users ?? []} roles={roleOptions} currentUserId={session.userId} />
        </Panel>
        <Panel title="مصفوفة الصلاحيات">
          <p className="mb-4 text-sm text-muted">فعّل أو عطّل صلاحيات كل دور. صلاحيات مدير النظام ثابتة لمنع فقدان الوصول.</p>
          <PermissionMatrix
            roles={(roles ?? []).map((r) => ({ key: r.key, name: r.name_ar }))}
            permissions={(perms ?? []).map((p) => ({ key: p.key, description: p.description }))}
            granted={(rp ?? []).map((x) => `${x.role_key}:${x.permission_key}`)}
          />
        </Panel>
      </div>
    </>
  );
}
