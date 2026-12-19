import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, CalendarClock, Eye, Inbox, MessageSquare, Newspaper, Users, UsersRound } from "lucide-react";
import { getAdminSession } from "@/lib/auth/session";
import { getServerClient } from "@/lib/supabase/server";
import { isDemoDataPresent } from "@/lib/settings";
import { formatDate, formatDateTime } from "@/lib/format";
import { AdminHeader, Panel, StatusBadge } from "@/components/admin/ui";
import { ViewsChart } from "@/components/admin/views-chart";
import { OPTIONS } from "@/lib/admin/resources";

export const metadata: Metadata = { title: "لوحة المعلومات" };

const tz = process.env.NEXT_PUBLIC_TIMEZONE || "Africa/Cairo";
const dayKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(d);
/** Start of the 14-day analytics window (request time; this page is dynamic). */
const windowStart = () => new Date(Date.now() - 13 * 86_400_000);

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const session = (await getAdminSession())!;
  const can = (p: string) => session.permissions.has(p);
  const db = await getServerClient();
  const since = windowStart();
  const count = (q: PromiseLike<{ count: number | null }>, allowed: boolean) => (allowed ? q.then((r) => r.count ?? 0) : Promise.resolve(null));

  const [news, players, pendingComments, newMessages, newApplications, subscribers, upcoming, views, audit, demo] = await Promise.all([
    count(db.from("news").select("id", { count: "exact", head: true }).eq("status", "published").is("deleted_at", null), can("news.manage")),
    count(db.from("players").select("id", { count: "exact", head: true }).is("deleted_at", null), can("players.manage")),
    count(db.from("comments").select("id", { count: "exact", head: true }).eq("status", "pending"), can("comments.moderate")),
    count(db.from("contact_messages").select("id", { count: "exact", head: true }).eq("status", "new"), can("messages.manage")),
    count(db.from("academy_applications").select("id", { count: "exact", head: true }).eq("status", "new"), can("academy.manage")),
    count(db.from("subscribers").select("id", { count: "exact", head: true }).is("unsubscribed_at", null), can("messages.manage")),
    db
      .from("matches")
      .select("id, kickoff_at, status, home:teams!matches_home_team_id_fkey(name_ar), away:teams!matches_away_team_id_fkey(name_ar)")
      .is("deleted_at", null)
      .in("status", ["scheduled", "live", "half_time"])
      .order("kickoff_at")
      .limit(5),
    db.from("page_views").select("day, path, views").gte("day", dayKey(since)),
    can("audit.view") ? db.from("audit_logs").select("id, actor_email, action, entity, summary, created_at").order("id", { ascending: false }).limit(8) : Promise.resolve({ data: null }),
    isDemoDataPresent(),
  ]);

  // Views per day (fill gaps with zero) and top paths
  const perDay = new Map<string, number>();
  const perPath = new Map<string, number>();
  for (const v of views.data ?? []) {
    perDay.set(v.day, (perDay.get(v.day) ?? 0) + v.views);
    perPath.set(v.path, (perPath.get(v.path) ?? 0) + v.views);
  }
  const series = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(since.getTime() + i * 86_400_000);
    const key = dayKey(d);
    return { day: key, label: formatDate(d, "ar", { day: "numeric", month: "short", year: undefined }), views: perDay.get(key) ?? 0 };
  });
  const totalViews = series.reduce((s, d) => s + d.views, 0);
  const topPaths = [...perPath].sort((a, b) => b[1] - a[1]).slice(0, 6);

  const tiles = [
    { label: "أخبار منشورة", value: news, href: "/admin/news", icon: Newspaper },
    { label: "اللاعبون", value: players, href: "/admin/players", icon: UsersRound },
    { label: "تعليقات بانتظار المراجعة", value: pendingComments, href: "/admin/comments?status=pending", icon: MessageSquare, alert: true },
    { label: "رسائل جديدة", value: newMessages, href: "/admin/messages?status=new", icon: Inbox, alert: true },
    { label: "طلبات أكاديمية جديدة", value: newApplications, href: "/admin/applications?status=new", icon: Users, alert: true },
    { label: "مشتركو النشرة", value: subscribers, href: "/admin/subscribers", icon: Users },
  ].filter((t) => t.value !== null);
  const { denied } = await searchParams;

  return (
    <>
      <AdminHeader title={`أهلًا${session.fullName ? ` ${session.fullName}` : ""}`} description="نظرة عامة على المنصة" />
      {denied && (
        <p role="alert" className="mb-4 rounded-xl bg-danger/15 px-4 py-3 text-sm font-bold text-red-300">ليست لديك صلاحية الوصول إلى تلك الصفحة.</p>
      )}
      {demo && can("settings.manage") && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-accent/40 bg-accent/10 p-4 text-sm">
          <AlertTriangle className="text-accent" size={20} />
          <span className="flex-1 font-bold">المنصة تحتوي على بيانات تجريبية ظاهرة للجمهور. احذفها قبل الإطلاق الرسمي.</span>
          <Link href="/admin/settings#demo" className="rounded-lg bg-accent px-3 py-1.5 font-black text-black">إدارة البيانات التجريبية</Link>
        </div>
      )}

      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="group rounded-2xl border border-line bg-surface p-4 transition hover:border-white/25">
            <t.icon size={20} className={t.alert && t.value ? "text-accent" : "text-muted"} />
            <p className="mt-3 text-3xl font-black tabular-nums">{t.value}</p>
            <p className="text-sm text-muted group-hover:text-fg">{t.label}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="زيارات الموقع — آخر 14 يومًا" className="xl:col-span-2" actions={<span className="flex items-center gap-1.5 text-sm text-muted"><Eye size={16} /> {totalViews}</span>}>
          <ViewsChart data={series} />
        </Panel>
        <Panel title="الصفحات الأكثر زيارة">
          {topPaths.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">لا توجد زيارات مسجلة بعد.</p>
          ) : (
            <ol className="space-y-2 text-sm">
              {topPaths.map(([path, v]) => (
                <li key={path} className="flex items-center justify-between gap-3">
                  <span className="truncate" dir="ltr">{decodeURIComponent(path)}</span>
                  <b className="tabular-nums">{v}</b>
                </li>
              ))}
            </ol>
          )}
        </Panel>
        <Panel title="المباريات القادمة" actions={can("matches.manage") ? <Link href="/admin/matches" className="text-sm font-bold text-accent">إدارة</Link> : undefined}>
          {(upcoming.data ?? []).length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">لا توجد مباريات قادمة.</p>
          ) : (
            <ul className="space-y-3 text-sm">
              {(upcoming.data ?? []).map((m) => (
                <li key={m.id} className="flex items-center gap-3">
                  <CalendarClock size={16} className="shrink-0 text-muted" />
                  <span className="flex-1">
                    {can("matches.manage") ? (
                      <Link href={`/admin/matches/${m.id}`} className="font-bold hover:text-brand">{m.home?.name_ar} × {m.away?.name_ar}</Link>
                    ) : (
                      <b>{m.home?.name_ar} × {m.away?.name_ar}</b>
                    )}
                    <span className="block text-xs text-muted">{formatDateTime(m.kickoff_at, "ar")}</span>
                  </span>
                  <StatusBadge value={m.status} label={OPTIONS.matchStatus.find((o) => o.value === m.status)?.label} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        {audit.data && (
          <Panel title="آخر العمليات" className="xl:col-span-2" actions={<Link href="/admin/audit" className="text-sm font-bold text-accent">السجل الكامل</Link>}>
            <ul className="divide-y divide-line/60 text-sm">
              {audit.data.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-2 py-2">
                  <StatusBadge value={a.action} label={a.action === "insert" ? "إضافة" : a.action === "update" ? "تعديل" : a.action === "delete" ? "حذف" : a.action} />
                  <span className="text-muted">{a.entity}</span>
                  <span className="flex-1 truncate">{a.summary}</span>
                  <span className="text-xs text-muted" dir="ltr">{a.actor_email ?? "system"}</span>
                  <span className="text-xs text-muted">{formatDateTime(a.created_at, "ar")}</span>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
    </>
  );
}
