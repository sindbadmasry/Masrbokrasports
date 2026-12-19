import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth/session";
import { ADMIN_NAV } from "@/lib/admin/nav";
import { getSiteSettings } from "@/lib/settings";
import { getServerClient } from "@/lib/supabase/server";
import { AdminSidebar } from "@/components/admin/sidebar";

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (!session.permissions.has("dashboard.view")) redirect("/admin/login?error=no_access");

  const supabase = await getServerClient();
  const [{ identity }, role, pendingComments, newMessages, newApplications] = await Promise.all([
    getSiteSettings(),
    session.roleKey ? supabase.from("roles").select("name_ar").eq("key", session.roleKey).maybeSingle() : Promise.resolve({ data: null }),
    session.permissions.has("comments.moderate")
      ? supabase.from("comments").select("id", { count: "exact", head: true }).eq("status", "pending")
      : Promise.resolve({ count: 0 }),
    session.permissions.has("messages.manage")
      ? supabase.from("contact_messages").select("id", { count: "exact", head: true }).eq("status", "new")
      : Promise.resolve({ count: 0 }),
    session.permissions.has("academy.manage")
      ? supabase.from("academy_applications").select("id", { count: "exact", head: true }).eq("status", "new")
      : Promise.resolve({ count: 0 }),
  ]);

  const groups = ADMIN_NAV.map((g) => ({ ...g, items: g.items.filter((i) => session.permissions.has(i.permission)) })).filter((g) => g.items.length);

  return (
    <div className="lg:flex">
      <AdminSidebar
        groups={groups}
        siteName={identity.name_ar}
        user={{ email: session.email, role: role.data?.name_ar ?? session.roleKey ?? "" }}
        badges={{
          "/admin/comments": pendingComments.count ?? 0,
          "/admin/messages": newMessages.count ?? 0,
          "/admin/applications": newApplications.count ?? 0,
        }}
      />
      <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-8 lg:py-8">
        {children}
      </main>
    </div>
  );
}
