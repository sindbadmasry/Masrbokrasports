"use client";

import { useRef, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Upload, X } from "lucide-react";
import { uploadMediaAction } from "@/app/admin/actions/upload";
import type { Option } from "@/lib/admin/resources";
import { inputClass } from "@/components/ui/form";
import { cn } from "@/lib/utils";

/** ISO timestamp <-> value for <input type="datetime-local"> in the admin's local time zone. */
export function isoToLocalInput(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export function localInputToIso(value: string) {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}

export function DateTimeInput({ id, value, onChange, invalid }: { id: string; value: string; onChange: (v: string) => void; invalid?: boolean }) {
  return (
    <input
      id={id}
      type="datetime-local"
      dir="ltr"
      value={isoToLocalInput(value)}
      onChange={(e) => onChange(localInputToIso(e.target.value))}
      aria-invalid={invalid}
      className={inputClass}
    />
  );
}

function isVideo(url: string) {
  return /\.(mp4|webm)(\?|$)/i.test(url);
}

export function ImageInput({
  id,
  value,
  onChange,
  folder,
  accept = "image/jpeg,image/png,image/webp,image/avif,image/gif",
  invalid,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  folder: string;
  accept?: string;
  invalid?: boolean;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function upload(file: File) {
    setError(null);
    const fd = new FormData();
    fd.set("file", file);
    fd.set("folder", folder);
    start(async () => {
      const res = await uploadMediaAction(fd);
      if (res.ok) onChange(res.url);
      else setError(res.error);
    });
  }

  const showPreview = value && (/^https?:\/\//.test(value) || value.startsWith("/")) && !/youtu|vimeo/.test(value);

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input id={id} value={value} onChange={(e) => onChange(e.target.value)} dir="ltr" placeholder="https://… أو ارفع ملفًا" aria-invalid={invalid} className={inputClass} />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={pending}
          className="flex shrink-0 items-center gap-1.5 rounded-xl border border-line px-3 text-sm font-bold hover:border-white/30 disabled:opacity-50"
        >
          {pending ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />} رفع
        </button>
        <input
          ref={fileRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f);
            e.target.value = "";
          }}
        />
      </div>
      {error && <p role="alert" className="text-xs font-bold text-red-300">{error}</p>}
      {showPreview && (
        <div className="relative inline-block">
          {isVideo(value) ? (
            <video src={value} className="h-28 rounded-lg border border-line" muted controls />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="h-28 max-w-full rounded-lg border border-line bg-surface-2 object-contain" />
          )}
          <button type="button" onClick={() => onChange("")} aria-label="إزالة" className="absolute -end-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-danger text-white">
            <X size={14} />
          </button>
        </div>
      )}
      {!value && !pending && (
        <p className="flex items-center gap-1 text-xs text-muted">
          <ImagePlus size={14} /> JPG / PNG / WebP / AVIF — حتى 10 ميجابايت
        </p>
      )}
    </div>
  );
}

/** Ordered multi-select (order matters, e.g. tiebreakers). */
export function OrderedMultiSelect({ id, value, onChange, options }: { id: string; value: string[]; onChange: (v: string[]) => void; options: readonly Option[] }) {
  const label = (v: string) => options.find((o) => o.value === v)?.label ?? v;
  const move = (i: number, d: -1 | 1) => {
    const next = [...value];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const available = options.filter((o) => !value.includes(o.value));
  return (
    <div id={id} className="grid gap-3 sm:grid-cols-2">
      <ol className="space-y-1.5 rounded-xl border border-line bg-surface-2 p-2">
        {value.length === 0 && <li className="px-2 py-1.5 text-xs text-muted">لم يتم الاختيار</li>}
        {value.map((v, i) => (
          <li key={v} className="flex items-center gap-2 rounded-lg bg-surface px-2 py-1.5 text-sm">
            <span className="w-5 text-center font-black text-accent">{i + 1}</span>
            <span className="flex-1 font-bold">{label(v)}</span>
            <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="أعلى" className="rounded p-1 hover:bg-white/10 disabled:opacity-30"><ArrowUp size={14} /></button>
            <button type="button" onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label="أسفل" className="rounded p-1 hover:bg-white/10 disabled:opacity-30"><ArrowDown size={14} /></button>
            <button type="button" onClick={() => onChange(value.filter((x) => x !== v))} aria-label="إزالة" className="rounded p-1 text-red-300 hover:bg-white/10"><X size={14} /></button>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap content-start gap-1.5">
        {available.map((o) => (
          <button key={o.value} type="button" onClick={() => onChange([...value, o.value])} className="rounded-full border border-line px-3 py-1 text-xs font-bold hover:border-brand">
            + {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function TagPicker({ id, value, onChange, options }: { id: string; value: string[]; onChange: (v: string[]) => void; options: readonly Option[] }) {
  const [filter, setFilter] = useState("");
  const shown = options.filter((o) => !filter || o.label.includes(filter));
  return (
    <div id={id} className="space-y-2">
      {options.length > 8 && <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="ابحث في الوسوم…" className={inputClass} />}
      <div className="flex flex-wrap gap-1.5">
        {options.length === 0 && <p className="text-xs text-muted">لا توجد وسوم. أضفها من صفحة الوسوم.</p>}
        {shown.map((o) => {
          const on = value.includes(o.value);
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])}
              className={cn("rounded-full border px-3 py-1 text-xs font-bold", on ? "border-brand bg-brand text-white" : "border-line hover:border-white/30")}
            >
              #{o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Toggle({ id, checked, onChange, label }: { id: string; checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-surface-2 px-4 py-2.5">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span className="relative h-6 w-11 shrink-0 rounded-full bg-white/15 transition peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-brand/50 after:absolute after:top-0.5 after:start-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-[-20px] ltr:peer-checked:after:translate-x-5" />
      <span className="text-sm font-bold">{label}</span>
    </label>
  );
}
