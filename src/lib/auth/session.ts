import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getServerClient } from "@/lib/supabase/server";
import type { Permission } from "./permissions";

export interface AdminSession {
  userId: string;
  email: string;
  fullName: string | null;
  roleKey: string | null;
  permissions: Set<string>;
}

/** Current admin session (verified against Supabase Auth, not just the cookie). */
export const getAdminSession = cache(async (): Promise<AdminSession | null> => {
  const supabase = await getServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: profile }, { data: perms }] = await Promise.all([
    supabase.from("profiles").select("full_name, role_key, is_active, email").eq("id", user.id).maybeSingle(),
    supabase.rpc("my_permissions"),
  ]);
  if (!profile || !profile.is_active) return null;

  return {
    userId: user.id,
    email: profile.email || user.email || "",
    fullName: profile.full_name,
    roleKey: profile.role_key,
    permissions: new Set((perms as string[] | null) ?? []),
  };
});

/** Page guard: redirects to login, or to the dashboard when the permission is missing. */
export async function requirePagePermission(permission: Permission): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (!session.permissions.has("dashboard.view")) redirect("/admin/login?error=no_access");
  if (!session.permissions.has(permission)) redirect("/admin?denied=1");
  return session;
}

export class PermissionError extends Error {
  constructor(message = "forbidden") {
    super(message);
    this.name = "PermissionError";
  }
}

/** Server action guard. Throws PermissionError (RLS enforces the same rule in the DB). */
export async function requireActionPermission(permission: Permission): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session || !session.permissions.has(permission)) throw new PermissionError();
  return session;
}
