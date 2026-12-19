import type { Metadata } from "next";
import { requirePagePermission } from "@/lib/auth/session";
import { getServerClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";
import { inputClass } from "@/components/ui/form";
import { buttonClass } from "@/components/ui/primitives";
import { AdminHeader, Pager, StatusBadge } from "@/components/admin/ui";

export const metadata: Metadata = { title: "سجل العمليات" };
const PAGE = 50;
const ACTIONS: Record<string, string> = { insert: "إضافة", update: "تعديل", delete: "حذف" };

export default async function AuditPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requirePagePermission("audit.view");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const db = await getServerClient();
  let q = db.from("audit_logs").select("id, actor_email, action, entity, entity_id, summary, details, created_at", { count: "exact" });
  if (sp.entity && /^[a-z_]+$/.test(sp.entity)) q = q.eq("entity", sp.entity);
  if (sp.action && ACTIONS[sp.action]) q = q.eq("action", sp.action);
  if (sp.actor) q = q.ilike("actor_email", `%${sp.actor.replace(/[%_,()]/g, "")}%`);
  const { data, count } = await q.order("id", { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1);
  const { data: entities } = await db.rpc("audit_entities");

  const href = (p: number) => {
    const s = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, page: String(p) })) if (v) s.set(k, v);
    return `/admin/audit?${s}`;
  };

  return (
    <>
      <AdminHeader title="سجل العمليات" description="كل إضافة أو تعديل أو حذف عبر لوحة التحكم أو النماذج العامة، مع المستخدم والوقت." />
      <form method="get" className="mb-4 flex flex-wrap gap-2">
        <select name="entity" defaultValue={sp.entity ?? ""} aria-label="الجدول" className={`${inputClass} w-auto appearance-auto`}>
          <option value="">كل الجداول</option>
          {((entities as string[] | null) ?? []).map((e) => (
            <option key={e} value={e}>{e}</option>
          ))}
        </select>
        <select name="action" defaultValue={sp.action ?? ""} aria-label="العملية" className={`${inputClass} w-auto appearance-auto`}>
          <option value="">كل العمليات</option>
          {Object.entries(ACTIONS).map(([k, l]) => (
            <option key={k} value={k}>{l}</option>
          ))}
        </select>
        <input name="actor" defaultValue={sp.actor ?? ""} placeholder="بريد المستخدم" dir="ltr" aria-label="بريد المستخدم" className={`${inputClass} w-56`} />
        <button type="submit" className={buttonClass("secondary")}>تصفية</button>
      </form>
      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-line text-xs text-muted">
            <tr>
              <th className="p-3 text-start font-bold">الوقت</th>
              <th className="p-3 text-start font-bold">المستخدم</th>
              <th className="p-3 text-start font-bold">العملية</th>
              <th className="p-3 text-start font-bold">الجدول</th>
              <th className="p-3 text-start font-bold">الوصف</th>
            </tr>
          </thead>
          <tbody>
            {(data ?? []).length === 0 && (
              <tr>
                <td colSpan={5} className="p-10 text-center text-muted">لا توجد عمليات مطابقة.</td>
              </tr>
            )}
            {(data ?? []).map((a) => (
              <tr key={a.id} className="border-b border-line/60 align-top last:border-0">
                <td className="whitespace-nowrap p-3 text-xs">{formatDateTime(a.created_at, "ar")}</td>
                <td className="p-3 text-xs" dir="ltr">{a.actor_email ?? "system / public"}</td>
                <td className="p-3"><StatusBadge value={a.action} label={ACTIONS[a.action] ?? a.action} /></td>
                <td className="p-3 font-mono text-xs">{a.entity}</td>
                <td className="p-3">
                  <span>{a.summary ?? a.entity_id}</span>
                  {a.details && Object.keys(a.details as object).length > 0 && (
                    <details className="mt-1">
                      <summary className="cursor-pointer text-xs text-muted">التفاصيل</summary>
                      <pre className="mt-1 max-h-60 max-w-2xl overflow-auto rounded-lg bg-black/40 p-2 text-[11px]" dir="ltr">{JSON.stringify(a.details, null, 2)}</pre>
                    </details>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} total={count ?? 0} pageSize={PAGE} href={href} />
    </>
  );
}
