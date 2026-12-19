import { z } from "zod";
import type { FieldDef, ResourceDef } from "./resources";

/**
 * Builds the zod schema for a resource form. Shared by the client (react-hook-form)
 * and the server action (authoritative re-validation).
 * Empty strings become null so optional columns are cleared, not stored as "".
 */

export const MSG = {
  required: "هذا الحقل مطلوب",
  tooLong: "النص أطول من المسموح",
  url: "رابط غير صالح (يجب أن يبدأ بـ https:// أو /)",
  color: "لون غير صالح (مثال: #E10600)",
  slug: "حروف إنجليزية صغيرة وأرقام وشرطات فقط",
  date: "تاريخ غير صالح",
  number: "رقم غير صالح",
  min: (n: number) => `القيمة يجب ألا تقل عن ${n}`,
  max: (n: number) => `القيمة يجب ألا تزيد عن ${n}`,
  option: "اختيار غير صالح",
  uuid: "اختيار غير صالح",
};

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEFAULT_MAX: Partial<Record<FieldDef["type"], number>> = {
  text: 300,
  textarea: 5000,
  richtext: 200_000,
  url: 2000,
  image: 2000,
  slug: 120,
};

function stringField(f: FieldDef, check?: (v: string) => string | null) {
  const max = f.maxLength ?? DEFAULT_MAX[f.type] ?? 300;
  return z
    .union([z.string(), z.null(), z.undefined()])
    .transform((v) => (typeof v === "string" ? v.trim() : ""))
    .superRefine((v, ctx) => {
      if (!v) {
        if (f.required) ctx.addIssue({ code: "custom", message: MSG.required });
        return;
      }
      if (v.length > max) ctx.addIssue({ code: "custom", message: MSG.tooLong });
      const err = check?.(v);
      if (err) ctx.addIssue({ code: "custom", message: err });
    })
    .transform((v) => (v ? v : null));
}

function fieldSchema(f: FieldDef): z.ZodType {
  switch (f.type) {
    case "text":
    case "textarea":
    case "richtext":
      return stringField(f);
    case "url":
    case "image":
      return stringField(f, (v) => (/^https?:\/\/[^\s]+$/i.test(v) || /^\/[^\s/][^\s]*$/.test(v) ? null : MSG.url));
    case "color":
      return stringField(f, (v) => (/^#[0-9a-f]{6}$/i.test(v) ? null : MSG.color));
    case "slug":
      return stringField(f, (v) => (SLUG_RE.test(v) ? null : MSG.slug));
    case "date":
      return stringField(f, (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? null : MSG.date));
    case "datetime":
      return stringField(f, (v) => (!Number.isNaN(Date.parse(v)) ? null : MSG.date));
    case "select": {
      const values = new Set((f.options ?? []).map((o) => o.value));
      return stringField(f, (v) => (values.has(v) ? null : MSG.option));
    }
    case "relation":
      return stringField(f, (v) => (UUID_RE.test(v) ? null : MSG.uuid));
    case "number":
      return z
        .union([z.number(), z.string(), z.null(), z.undefined()])
        .transform((v, ctx) => {
          if (v === null || v === undefined || (typeof v === "string" && v.trim() === "")) {
            if (f.required) ctx.addIssue({ code: "custom", message: MSG.required });
            return null;
          }
          const n = typeof v === "number" ? v : Number(v.trim());
          if (!Number.isFinite(n) || (!f.step && !Number.isInteger(n))) {
            ctx.addIssue({ code: "custom", message: MSG.number });
            return null;
          }
          if (f.min !== undefined && n < f.min) ctx.addIssue({ code: "custom", message: MSG.min(f.min) });
          if (f.max !== undefined && n > f.max) ctx.addIssue({ code: "custom", message: MSG.max(f.max) });
          return n;
        });
    case "boolean":
      return z.union([z.boolean(), z.literal("on"), z.literal("true"), z.literal("false"), z.null(), z.undefined()]).transform((v) => v === true || v === "on" || v === "true");
    case "multiselect": {
      const values = (f.options ?? []).map((o) => o.value) as [string, ...string[]];
      return z
        .array(z.enum(values, { message: MSG.option }))
        .max(values.length)
        .nullish()
        .transform((v) => [...new Set(v ?? [])]);
    }
    case "textlist":
      return z
        .union([z.array(z.string()), z.string(), z.null(), z.undefined()])
        .transform((v) =>
          (Array.isArray(v) ? v : (v ?? "").split(/[,،\n]/))
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 100),
        )
        .refine((arr) => arr.every((s) => s.length <= 60), MSG.tooLong);
    case "tags":
      return z
        .array(z.string().regex(UUID_RE, MSG.uuid))
        .max(30)
        .nullish()
        .transform((v) => [...new Set(v ?? [])]);
  }
}

export function buildResourceSchema(resource: Pick<ResourceDef, "fields">) {
  const shape: Record<string, z.ZodType> = {};
  for (const f of resource.fields) shape[f.name] = fieldSchema(f);
  return z.object(shape);
}

/** Initial form values for a record (or defaults for a new one). */
export function initialValues(resource: Pick<ResourceDef, "fields">, record?: Record<string, unknown> | null) {
  const values: Record<string, unknown> = {};
  for (const f of resource.fields) {
    const raw = record ? record[f.name] : f.default;
    switch (f.type) {
      case "boolean":
        values[f.name] = Boolean(raw ?? false);
        break;
      case "multiselect":
      case "tags":
        values[f.name] = Array.isArray(raw) ? raw : [];
        break;
      case "textlist":
        values[f.name] = Array.isArray(raw) ? raw.join(", ") : (raw ?? "");
        break;
      case "number":
        values[f.name] = raw === null || raw === undefined ? "" : String(raw);
        break;
      default:
        values[f.name] = raw === null || raw === undefined ? "" : String(raw);
    }
  }
  return values;
}
