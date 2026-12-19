"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, ExternalLink, Loader2, Save } from "lucide-react";
import { getResource, type FieldDef, type Option } from "@/lib/admin/resources";
import { buildResourceSchema } from "@/lib/admin/schema";
import { saveResourceAction } from "@/app/admin/actions/resources";
import { Field, inputClass } from "@/components/ui/form";
import { Button } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { DateTimeInput, ImageInput, OrderedMultiSelect, TagPicker, Toggle } from "./fields";
import { RichTextEditor } from "./rich-text-editor";

type Values = Record<string, unknown>;

export function ResourceForm({
  resourceKey,
  id,
  initial,
  relationOptions,
  publicHref,
}: {
  resourceKey: string;
  id: string | null;
  initial: Values;
  relationOptions: Record<string, Option[]>;
  publicHref?: string | null;
}) {
  const resource = getResource(resourceKey)!;
  const router = useRouter();
  const schema = useMemo(() => buildResourceSchema(resource), [resource]);
  const form = useForm<Values>({ defaultValues: initial, resolver: zodResolver(schema) as unknown as Resolver<Values>, mode: "onBlur" });
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const errors = form.formState.errors;

  const submit = form.handleSubmit(
    (values) => {
      setMessage(null);
      start(async () => {
        const res = await saveResourceAction(resource.key, id, values);
        if (!res.ok) {
          for (const [k, msg] of Object.entries(res.fieldErrors ?? {})) form.setError(k, { message: msg });
          setMessage({ tone: "error", text: res.error });
          return;
        }
        if (!id && res.id) {
          router.replace(`/admin/${resource.key}/${res.id}?created=1`);
          return;
        }
        form.reset(values);
        setMessage({ tone: "ok", text: "تم الحفظ بنجاح، وتم تحديث الموقع." });
        router.refresh();
      });
    },
    () => setMessage({ tone: "error", text: "يرجى مراجعة الحقول المظللة" }),
  );

  const renderField = (f: FieldDef) => {
    const fid = `f-${f.name}`;
    const err = errors[f.name]?.message as string | undefined;
    if (f.type === "boolean") {
      return (
        <div key={f.name} className={cn(f.wide && "sm:col-span-2")}>
          <Controller control={form.control} name={f.name} render={({ field }) => <Toggle id={fid} checked={Boolean(field.value)} onChange={field.onChange} label={f.label} />} />
          {f.help && <p className="mt-1 text-xs text-muted">{f.help}</p>}
        </div>
      );
    }
    let control: React.ReactNode;
    switch (f.type) {
      case "textarea":
        control = <textarea id={fid} dir={f.dir} rows={4} maxLength={f.maxLength} aria-invalid={!!err} className={cn(inputClass, "min-h-24")} {...form.register(f.name)} />;
        break;
      case "richtext":
        control = (
          <Controller
            control={form.control}
            name={f.name}
            render={({ field }) => <RichTextEditor id={fid} value={String(field.value ?? "")} onChange={field.onChange} dir={f.dir} folder={resource.key} invalid={!!err} />}
          />
        );
        break;
      case "select":
      case "relation": {
        const opts = f.type === "select" ? (f.options ?? []) : (relationOptions[f.name] ?? []);
        control = (
          <select id={fid} aria-invalid={!!err} className={cn(inputClass, "appearance-auto")} {...form.register(f.name)}>
            <option value="">{f.required ? "— اختر —" : "— بدون —"}</option>
            {opts.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        );
        break;
      }
      case "number":
        control = <input id={fid} type="number" inputMode="decimal" dir="ltr" step={f.step ?? 1} min={f.min} max={f.max} aria-invalid={!!err} className={inputClass} {...form.register(f.name)} />;
        break;
      case "date":
        control = <input id={fid} type="date" dir="ltr" aria-invalid={!!err} className={inputClass} {...form.register(f.name)} />;
        break;
      case "datetime":
        control = <Controller control={form.control} name={f.name} render={({ field }) => <DateTimeInput id={fid} value={String(field.value ?? "")} onChange={field.onChange} invalid={!!err} />} />;
        break;
      case "image":
        control = (
          <Controller
            control={form.control}
            name={f.name}
            render={({ field }) => (
              <ImageInput
                id={fid}
                value={String(field.value ?? "")}
                onChange={field.onChange}
                folder={resource.key}
                invalid={!!err}
                accept={resource.key === "media" && f.name === "url" ? "image/jpeg,image/png,image/webp,image/avif,image/gif,video/mp4,video/webm" : undefined}
              />
            )}
          />
        );
        break;
      case "color":
        control = (
          <Controller
            control={form.control}
            name={f.name}
            render={({ field }) => (
              <div className="flex gap-2">
                <input type="color" aria-label={f.label} value={/^#[0-9a-f]{6}$/i.test(String(field.value)) ? String(field.value) : "#000000"} onChange={field.onChange} className="h-11 w-14 cursor-pointer rounded-xl border border-line bg-surface-2" />
                <input id={fid} dir="ltr" value={String(field.value ?? "")} onChange={field.onChange} placeholder="#E10600" aria-invalid={!!err} className={inputClass} />
              </div>
            )}
          />
        );
        break;
      case "multiselect":
        control = <Controller control={form.control} name={f.name} render={({ field }) => <OrderedMultiSelect id={fid} value={(field.value as string[]) ?? []} onChange={field.onChange} options={f.options ?? []} />} />;
        break;
      case "tags":
        control = <Controller control={form.control} name={f.name} render={({ field }) => <TagPicker id={fid} value={(field.value as string[]) ?? []} onChange={field.onChange} options={relationOptions[f.name] ?? []} />} />;
        break;
      case "url":
      case "slug":
        control = <input id={fid} dir="ltr" maxLength={f.maxLength} aria-invalid={!!err} className={inputClass} {...form.register(f.name)} />;
        break;
      default:
        control = <input id={fid} dir={f.dir} maxLength={f.maxLength} aria-invalid={!!err} className={inputClass} {...form.register(f.name)} />;
    }
    return (
      <Field key={f.name} label={f.label} htmlFor={fid} required={f.required} error={err} hint={f.help} className={cn((f.wide || f.type === "richtext") && "sm:col-span-2")}>
        {control}
      </Field>
    );
  };

  const main = resource.fields.filter((f) => f.group !== "seo");
  const seo = resource.fields.filter((f) => f.group === "seo");

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <div className="grid gap-5 rounded-2xl border border-line bg-surface p-5 sm:grid-cols-2">{main.map(renderField)}</div>
      {seo.length > 0 && (
        <details className="rounded-2xl border border-line bg-surface p-5">
          <summary className="cursor-pointer font-black">تحسين محركات البحث (SEO)</summary>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">{seo.map(renderField)}</div>
        </details>
      )}
      <div className="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface/95 p-3 backdrop-blur">
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
          {id ? "حفظ التعديلات" : `إضافة ${resource.singular}`}
        </Button>
        {publicHref && (
          <a href={publicHref} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-sm font-bold text-muted hover:text-fg">
            <ExternalLink size={16} /> عرض في الموقع
          </a>
        )}
        {message && (
          <p role={message.tone === "ok" ? "status" : "alert"} className={cn("flex items-center gap-2 text-sm font-bold", message.tone === "ok" ? "text-green-300" : "text-red-300")}>
            {message.tone === "ok" && <CheckCircle2 size={16} />} {message.text}
          </p>
        )}
        {form.formState.isDirty && !pending && <span className="text-xs text-amber-300">تغييرات غير محفوظة</span>}
      </div>
    </form>
  );
}
