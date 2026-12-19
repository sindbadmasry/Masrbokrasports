"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ExternalLink, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { addStandingTeamAction, removeStandingTeamAction, updateStandingAction } from "@/app/admin/actions/competition";
import { inputClass } from "@/components/ui/form";
import { Button } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

type Row = { team_id: string; name: string; group_name: string; points_adjustment: number; adjustment_note: string };

export function StandingsEditor({ competitionId, rows, teams, publicHref }: { competitionId: string; rows: Row[]; teams: { id: string; name: string }[]; publicHref: string | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [edits, setEdits] = useState<Record<string, Row>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const inComp = new Set(rows.map((r) => r.team_id));
  const available = teams.filter((t) => !inComp.has(t.id));
  const small = cn(inputClass, "px-2 py-1.5");

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, ok: string) =>
    start(async () => {
      const res = await fn();
      setMsg(res.ok ? { ok: true, text: ok } : { ok: false, text: res.error ?? "تعذر التنفيذ" });
      if (res.ok) {
        setEdits({});
        setSelected([]);
        router.refresh();
      }
    });

  return (
    <section className="mt-10 rounded-2xl border border-line bg-surface p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black">الفرق المشاركة وجدول الترتيب</h2>
          <p className="text-sm text-muted">يُحسب الترتيب تلقائيًا من نتائج المباريات المنتهية ومعايير كسر التعادل. استخدم «تعديل النقاط» للخصم أو الإضافة بقرار رسمي.</p>
        </div>
        {publicHref && (
          <a href={publicHref} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-sm font-bold text-muted hover:text-fg">
            <ExternalLink size={16} /> عرض الجدول
          </a>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="p-2 text-start font-bold">الفريق</th>
              <th className="p-2 text-start font-bold">المجموعة</th>
              <th className="p-2 text-start font-bold">تعديل النقاط</th>
              <th className="p-2 text-start font-bold">سبب التعديل</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="p-6 text-center text-muted">لم تتم إضافة فرق بعد.</td>
              </tr>
            )}
            {rows.map((r) => {
              const e = edits[r.team_id] ?? r;
              const dirty = !!edits[r.team_id];
              const set = (patch: Partial<Row>) => setEdits((x) => ({ ...x, [r.team_id]: { ...e, ...patch } }));
              return (
                <tr key={r.team_id} className="border-t border-line/60">
                  <td className="p-2 font-bold">{r.name}</td>
                  <td className="p-2"><input aria-label="المجموعة" value={e.group_name} onChange={(x) => set({ group_name: x.target.value })} className={cn(small, "w-24")} maxLength={20} /></td>
                  <td className="p-2"><input aria-label="تعديل النقاط" type="number" min={-100} max={100} value={e.points_adjustment} onChange={(x) => set({ points_adjustment: Number(x.target.value) })} className={cn(small, "w-20")} dir="ltr" /></td>
                  <td className="p-2"><input aria-label="سبب التعديل" value={e.adjustment_note} onChange={(x) => set({ adjustment_note: x.target.value })} className={small} maxLength={200} /></td>
                  <td className="p-2">
                    <div className="flex justify-end gap-1">
                      {dirty && (
                        <button type="button" disabled={pending} onClick={() => run(() => updateStandingAction(competitionId, r.team_id, e), "تم الحفظ")} aria-label="حفظ" className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-white">
                          <Save size={15} />
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => window.confirm(`إزالة ${r.name} من البطولة؟`) && run(() => removeStandingTeamAction(competitionId, r.team_id), "تمت الإزالة")}
                        aria-label="إزالة"
                        className="grid h-8 w-8 place-items-center rounded-lg text-red-300 hover:bg-red-500/10"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {available.length > 0 && (
        <div className="mt-5 rounded-xl border border-line bg-surface-2/50 p-3">
          <p className="mb-2 text-sm font-bold">إضافة فرق</p>
          <div className="flex flex-wrap gap-1.5">
            {available.map((t) => {
              const on = selected.includes(t.id);
              return (
                <button key={t.id} type="button" aria-pressed={on} onClick={() => setSelected((s) => (on ? s.filter((x) => x !== t.id) : [...s, t.id]))} className={cn("rounded-full border px-3 py-1 text-xs font-bold", on ? "border-brand bg-brand text-white" : "border-line hover:border-white/30")}>
                  {t.name}
                </button>
              );
            })}
          </div>
          <Button type="button" size="sm" className="mt-3" disabled={pending || selected.length === 0} onClick={() => run(() => addStandingTeamAction(competitionId, selected), "تمت الإضافة")}>
            {pending ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} إضافة المحدد ({selected.length})
          </Button>
        </div>
      )}
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={cn("mt-3 flex items-center gap-1.5 text-sm font-bold", msg.ok ? "text-green-300" : "text-red-300")}>
          {msg.ok && <CheckCircle2 size={16} />} {msg.text}
        </p>
      )}
    </section>
  );
}
