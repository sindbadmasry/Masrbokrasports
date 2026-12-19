import { getAdminSession } from "@/lib/auth/session";
import { getServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const csvCell = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  // Neutralise spreadsheet formula injection and quote every cell.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

/** CSV export of active newsletter subscribers (messages.manage). */
export async function GET() {
  const session = await getAdminSession();
  if (!session?.permissions.has("messages.manage")) return new Response("Forbidden", { status: 403 });
  const db = await getServerClient();
  const { data, error } = await db.from("subscribers").select("email, locale, created_at, unsubscribed_at").order("created_at");
  if (error) return new Response("Error", { status: 500 });
  const rows = [["email", "locale", "subscribed_at", "unsubscribed_at"], ...(data ?? []).map((r) => [r.email, r.locale, r.created_at, r.unsubscribed_at])];
  const csv = "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="subscribers-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
