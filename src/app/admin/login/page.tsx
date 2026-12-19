import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth/session";
import { getSiteSettings } from "@/lib/settings";
import { AppImage } from "@/components/ui/app-image";
import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = { title: "تسجيل الدخول" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const session = await getAdminSession();
  if (session?.permissions.has("dashboard.view")) redirect("/admin");
  const { error } = await searchParams;
  const { identity } = await getSiteSettings();
  return (
    <main className="bg-broadcast grid min-h-dvh place-items-center px-4">
      <div className="w-full max-w-md rounded-3xl border border-line bg-surface/90 p-8 shadow-2xl backdrop-blur">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <AppImage src={identity.logo_url || "/brand/crest.svg"} alt="" width={72} height={72} className="h-18 w-18 object-contain" />
          <h1 className="text-2xl font-black">{identity.name_ar}</h1>
          <p className="text-sm text-muted">لوحة التحكم — تسجيل الدخول</p>
        </div>
        {error === "no_access" && (
          <p role="alert" className="mb-4 rounded-xl bg-danger/15 px-4 py-3 text-sm font-bold text-red-300">
            هذا الحساب لا يملك صلاحية الدخول إلى لوحة التحكم.
          </p>
        )}
        <LoginForm />
      </div>
    </main>
  );
}
