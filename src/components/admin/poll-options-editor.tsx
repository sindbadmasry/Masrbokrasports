"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { deletePollOptionAction, resetPollVotesAction, savePollOptionAction } from "@/app/admin/actions/poll";
import { inputClass } from "@/components/ui/form";
import { Button } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

type Opt = { id: string; label_ar: string; label_en: string; player_id: string; sort_order: number; votes: number };

export function PollOptionsEditor({ pollId, options, players, totalVotes }: { pollId: string; options: Opt[]; players: { id: string; label: string }[]; totalVotes: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [edits, setEdits] = useState<Record<string, Opt>>({});
  const blank: Opt = { id: "", label_ar: "", label_en: "", player_id: "", sort_order: options.length + 1, votes: 0 };
  const [draft, setDraft] = useState<Opt>(blank);
  const small = cn(inputClass, "px-2 py-1.5");

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, ok: string, after?: () => void) =>
    start(async () => {
      const res = await fn();
      setMsg(res.ok ? { ok: true, text: ok } : { ok: false, text: res.error ?? "تعذر التنفيذ" });
      if (res.ok) {
        after?.();
        router.refresh();
      }
    });

  const fields = (o: Opt, set: (p: Partial<Opt>) => void) => (
    <>
      <td className="p-1"><input aria-label="الخيار (عربي)" value={o.label_ar} onChange={(e) => set({ label_ar: e.target.value })} className={small} maxLength={120} /></td>
      <td className="p-1"><input aria-label="Option (English)" dir="ltr" value={o.label_en} onChange={(e) => set({ label_en: e.target.value })} className={small} maxLength={120} /></td>
      <td className="p-1">
        <select aria-label="لاعب" value={o.player_id} onChange={(e) => set({ player_id: e.target.value })} className={small}>
          <option value="">— بدون —</option>
          {players.map((p) => (
            <option key={p.id} value={p.id}>{p.label}</option>
          ))}
        </select>
      </td>
      <td className="p-1"><input aria-label="الترتيب" type="number" min={0} value={o.sort_order} onChange={(e) => set({ sort_order: Number(e.target.value) })} className={cn(small, "w-16")} dir="ltr" /></td>
    </>
  );

  return (
    <section className="mt-10 rounded-2xl border border-line bg-surface p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black">خيارات التصويت</h2>
          <p className="text-sm text-muted">إجمالي الأصوات: <b className="text-fg">{totalVotes}</b>. صوت واحد لكل جهاز، مع حماية من التكرار.</p>
        </div>
        {totalVotes > 0 && (
          <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => window.confirm("تصفير كل الأصوات؟ لا يمكن التراجع.") && run(() => resetPollVotesAction(pollId), "تم تصفير الأصوات")}>
            <RotateCcw size={16} /> تصفير الأصوات
          </Button>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="p-1 text-start font-bold">الخيار (عربي)</th>
              <th className="p-1 text-start font-bold">English</th>
              <th className="p-1 text-start font-bold">لاعب (صورة واسم تلقائي)</th>
              <th className="p-1 text-start font-bold">ترتيب</th>
              <th className="p-1 text-start font-bold">الأصوات</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {options.map((o) => {
              const e = edits[o.id] ?? o;
              const set = (p: Partial<Opt>) => setEdits((x) => ({ ...x, [o.id]: { ...e, ...p } }));
              return (
                <tr key={o.id} className="border-t border-line/60">
                  {fields(e, set)}
                  <td className="p-1 font-black tabular-nums">{o.votes}</td>
                  <td className="p-1">
                    <div className="flex justify-end gap-1">
                      {edits[o.id] && (
                        <button type="button" disabled={pending} aria-label="حفظ" onClick={() => run(() => savePollOptionAction(pollId, o.id, e), "تم الحفظ", () => setEdits({}))} className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-white">
                          <Save size={15} />
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={pending}
                        aria-label="حذف"
                        onClick={() => window.confirm(o.votes ? `حذف الخيار مع ${o.votes} صوتًا؟` : "حذف هذا الخيار؟") && run(() => deletePollOptionAction(pollId, o.id), "تم الحذف")}
                        className="grid h-8 w-8 place-items-center rounded-lg text-red-300 hover:bg-red-500/10"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            <tr className="border-t border-line/60 bg-surface-2/40">
              {fields(draft, (p) => setDraft((d) => ({ ...d, ...p })))}
              <td />
              <td className="p-1">
                <Button type="button" size="sm" disabled={pending} onClick={() => run(() => savePollOptionAction(pollId, null, draft), "تمت الإضافة", () => setDraft({ ...blank, sort_order: options.length + 2 }))}>
                  {pending ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} إضافة
                </Button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={cn("mt-3 flex items-center gap-1.5 text-sm font-bold", msg.ok ? "text-green-300" : "text-red-300")}>
          {msg.ok && <CheckCircle2 size={16} />} {msg.text}
        </p>
      )}
    </section>
  );
}
