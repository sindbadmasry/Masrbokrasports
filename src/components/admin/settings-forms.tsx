"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowDown, ArrowUp, CheckCircle2, Eye, EyeOff, Loader2, Save, Trash2 } from "lucide-react";
import { purgeDemoDataAction, saveSettingsAction } from "@/app/admin/actions/settings";
import type { SiteSettings } from "@/lib/settings/schema";
import { Field, inputClass } from "@/components/ui/form";
import { Button } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { ImageInput } from "./fields";

type FieldSpec = {
  name: string;
  label: string;
  type?: "text" | "textarea" | "image" | "color" | "number" | "select" | "url";
  options?: { value: string; label: string }[];
  dir?: "ltr" | "rtl";
  help?: string;
  wide?: boolean;
};

function useSave(key: string) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const save = (value: unknown) =>
    start(async () => {
      setMsg(null);
      const res = await saveSettingsAction(key, value);
      setFieldErrors(res.ok ? {} : (res.fieldErrors ?? {}));
      setMsg(res.ok ? { ok: true, text: "تم الحفظ وتحديث الموقع" } : { ok: false, text: res.error });
      if (res.ok) router.refresh();
    });
  const footer = (onClick: () => void) => (
    <div className="mt-5 flex flex-wrap items-center gap-3">
      <Button type="button" onClick={onClick} disabled={pending}>
        {pending ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />} حفظ
      </Button>
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={cn("flex items-center gap-1.5 text-sm font-bold", msg.ok ? "text-green-300" : "text-red-300")}>
          {msg.ok && <CheckCircle2 size={16} />} {msg.text}
        </p>
      )}
    </div>
  );
  return { save, footer, fieldErrors };
}

export function SettingsSection({ settingsKey, initial, fields }: { settingsKey: string; initial: Record<string, unknown>; fields: FieldSpec[] }) {
  const [values, setValues] = useState<Record<string, unknown>>(initial);
  const { save, footer, fieldErrors } = useSave(settingsKey);
  const set = (k: string, v: unknown) => setValues((x) => ({ ...x, [k]: v }));

  return (
    <div>
      <div className="grid gap-5 sm:grid-cols-2">
        {fields.map((f) => {
          const id = `${settingsKey}-${f.name}`;
          const v = values[f.name];
          let control: React.ReactNode;
          switch (f.type) {
            case "textarea":
              control = <textarea id={id} dir={f.dir} rows={3} value={String(v ?? "")} onChange={(e) => set(f.name, e.target.value)} className={cn(inputClass, "min-h-20")} />;
              break;
            case "image":
              control = <ImageInput id={id} value={String(v ?? "")} onChange={(x) => set(f.name, x)} folder="settings" />;
              break;
            case "color":
              control = (
                <div className="flex gap-2">
                  <input type="color" aria-label={f.label} value={String(v ?? "#000000")} onChange={(e) => set(f.name, e.target.value.toUpperCase())} className="h-11 w-14 cursor-pointer rounded-xl border border-line bg-surface-2" />
                  <input id={id} dir="ltr" value={String(v ?? "")} onChange={(e) => set(f.name, e.target.value)} className={inputClass} />
                </div>
              );
              break;
            case "number":
              control = <input id={id} type="number" dir="ltr" value={v === null || v === undefined ? "" : String(v)} onChange={(e) => set(f.name, e.target.value === "" ? null : Number(e.target.value))} className={inputClass} />;
              break;
            case "select":
              control = (
                <select id={id} value={String(v ?? "")} onChange={(e) => set(f.name, e.target.value || null)} className={cn(inputClass, "appearance-auto")}>
                  {f.options?.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              );
              break;
            default:
              control = <input id={id} dir={f.dir ?? (f.type === "url" ? "ltr" : undefined)} value={String(v ?? "")} onChange={(e) => set(f.name, e.target.value)} className={inputClass} />;
          }
          return (
            <Field key={f.name} label={f.label} htmlFor={id} hint={f.help} error={fieldErrors[f.name]} className={cn(f.wide && "sm:col-span-2")}>
              {control}
            </Field>
          );
        })}
      </div>
      {footer(() => save(values))}
    </div>
  );
}

type OrderedItem = { key: string; visible: boolean; label_ar?: string; label_en?: string };

export function OrderedSettings({
  settingsKey,
  listKey,
  initial,
  labels,
  editableLabels,
  extra,
}: {
  settingsKey: "navigation" | "homepage";
  listKey: "items" | "sections";
  initial: Record<string, unknown>;
  labels: Record<string, string>;
  editableLabels?: boolean;
  extra?: (value: Record<string, unknown>, set: (k: string, v: unknown) => void) => React.ReactNode;
}) {
  const [value, setValue] = useState<Record<string, unknown>>(initial);
  const items = value[listKey] as OrderedItem[];
  const setItems = (next: OrderedItem[]) => setValue((v) => ({ ...v, [listKey]: next }));
  const { save, footer } = useSave(settingsKey);
  const move = (i: number, d: -1 | 1) => {
    const next = [...items];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    setItems(next);
  };
  const patch = (i: number, p: Partial<OrderedItem>) => setItems(items.map((it, k) => (k === i ? { ...it, ...p } : it)));

  return (
    <div>
      {extra?.(value, (k, v) => setValue((x) => ({ ...x, [k]: v })))}
      <ol className="space-y-2">
        {items.map((it, i) => (
          <li key={it.key} className={cn("flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2", !it.visible && "opacity-60")}>
            <span className="w-6 text-center font-black text-accent">{i + 1}</span>
            <span className="min-w-28 flex-1 font-bold">{labels[it.key] ?? it.key}</span>
            {editableLabels && (
              <>
                <input aria-label={`اسم مخصص (عربي) — ${labels[it.key]}`} placeholder="اسم مخصص (عربي)" value={it.label_ar ?? ""} onChange={(e) => patch(i, { label_ar: e.target.value })} className={cn(inputClass, "w-40 px-2 py-1.5")} maxLength={40} />
                <input aria-label={`Custom label (English) — ${labels[it.key]}`} placeholder="Custom label (EN)" dir="ltr" value={it.label_en ?? ""} onChange={(e) => patch(i, { label_en: e.target.value })} className={cn(inputClass, "w-40 px-2 py-1.5")} maxLength={40} />
              </>
            )}
            <button type="button" onClick={() => patch(i, { visible: !it.visible })} aria-pressed={it.visible} aria-label={it.visible ? "إخفاء" : "إظهار"} title={it.visible ? "ظاهر — اضغط للإخفاء" : "مخفي — اضغط للإظهار"} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-white/10">
              {it.visible ? <Eye size={16} /> : <EyeOff size={16} />}
            </button>
            <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="تحريك لأعلى" className="grid h-8 w-8 place-items-center rounded-lg hover:bg-white/10 disabled:opacity-30">
              <ArrowUp size={16} />
            </button>
            <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="تحريك لأسفل" className="grid h-8 w-8 place-items-center rounded-lg hover:bg-white/10 disabled:opacity-30">
              <ArrowDown size={16} />
            </button>
          </li>
        ))}
      </ol>
      {footer(() => save(value))}
    </div>
  );
}

export function DemoDataPanel({ present }: { present: boolean }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const phrase = "حذف البيانات التجريبية";

  if (!present) {
    return (
      <p className="flex items-center gap-2 text-sm font-bold text-green-300">
        <CheckCircle2 size={18} /> لا توجد بيانات تجريبية. المنصة جاهزة للبيانات الحقيقية.
      </p>
    );
  }
  return (
    <div className="space-y-3">
      <p className="flex items-start gap-2 text-sm">
        <AlertTriangle size={18} className="mt-0.5 shrink-0 text-accent" />
        تحذف هذه العملية كل السجلات المعلّمة كبيانات تجريبية (DEMO): الأخبار، المباريات، اللاعبين، البطولات، الوسائط وغيرها. البيانات التي أضفتها بنفسك لا تتأثر. لا يمكن التراجع.
      </p>
      <label htmlFor="purge-confirm" className="block text-sm">
        للتأكيد اكتب: <b className="text-accent">{phrase}</b>
      </label>
      <div className="flex flex-wrap gap-2">
        <input id="purge-confirm" value={text} onChange={(e) => setText(e.target.value)} className={cn(inputClass, "max-w-sm")} />
        <Button
          type="button"
          variant="danger"
          disabled={pending || text !== phrase}
          onClick={() =>
            start(async () => {
              const res = await purgeDemoDataAction(text);
              if (res.ok) {
                const total = Object.values(res.data ?? {}).reduce((s, n) => s + Number(n), 0);
                setMsg({ ok: true, text: `تم حذف ${total} سجلًا تجريبيًا` });
                router.refresh();
              } else setMsg({ ok: false, text: res.error });
            })
          }
        >
          {pending ? <Loader2 size={18} className="animate-spin" /> : <Trash2 size={18} />} حذف البيانات التجريبية
        </Button>
      </div>
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={cn("text-sm font-bold", msg.ok ? "text-green-300" : "text-red-300")}>
          {msg.text}
        </p>
      )}
    </div>
  );
}

export type { SiteSettings };
