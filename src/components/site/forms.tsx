"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { Field, FormMessage, Honeypot, Input, Select, Textarea } from "@/components/ui/form";
import { academyApplicationAction, commentAction, contactAction } from "@/app/actions/public";
import { academyApplicationSchema, commentSchema, contactSchema, type ActionResult } from "@/lib/validation/public";
import type { Dictionary } from "@/lib/i18n";
import { STATIC_PREVIEW } from "@/lib/static-preview";

type Errors = Dictionary["errors"];

function errText(errors: Errors, code: string | undefined) {
  if (!code) return undefined;
  return (errors as Record<string, string>)[code] ?? errors.invalid;
}

function resultMessage(result: ActionResult | null, errors: Errors, fallback: string) {
  if (!result || result.ok) return null;
  if (result.error === "rate_limited") return errors.rateLimited;
  if (result.error === "invalid") return errors.invalid;
  return fallback;
}

/** Shared submit plumbing: client validation (RHF+zod) → server action (re-validates) → state. */
function useActionForm<S extends z.ZodType<Record<string, unknown>, Record<string, unknown>>>(
  schema: S,
  action: (input: unknown) => Promise<ActionResult>,
  defaults: z.input<S>,
) {
  const form = useForm<z.input<S>, unknown, z.output<S>>({ resolver: zodResolver(schema), defaultValues: defaults as never });
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  const submit = form.handleSubmit((values) => {
    start(async () => {
      try {
        const res = await action(values);
        setResult(res);
        if (res.ok) form.reset(defaults as never);
        else if (res.fieldErrors)
          for (const [k, v] of Object.entries(res.fieldErrors)) form.setError(k as never, { message: v });
      } catch {
        setResult({ ok: false, error: "server" });
      }
    });
  });
  return { form, result, pending, submit, setResult };
}

function ContactFormLive({ dict }: { dict: Dictionary }) {
  const { form, result, pending, submit } = useActionForm(contactSchema, contactAction, {
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
    website: "",
  });
  const e = form.formState.errors;
  const t = dict.contact;
  return (
    <form onSubmit={submit} noValidate className="relative space-y-4">
      <Honeypot {...form.register("website")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.name} htmlFor="c-name" required error={errText(dict.errors, e.name?.message)}>
          <Input id="c-name" autoComplete="name" aria-invalid={!!e.name} {...form.register("name")} />
        </Field>
        <Field label={t.email} htmlFor="c-email" required error={errText(dict.errors, e.email?.message)}>
          <Input id="c-email" type="email" autoComplete="email" dir="ltr" aria-invalid={!!e.email} {...form.register("email")} />
        </Field>
        <Field label={t.phone} htmlFor="c-phone" error={errText(dict.errors, e.phone?.message)}>
          <Input id="c-phone" type="tel" autoComplete="tel" dir="ltr" {...form.register("phone")} />
        </Field>
        <Field label={t.subject} htmlFor="c-subject" required error={errText(dict.errors, e.subject?.message)}>
          <Input id="c-subject" aria-invalid={!!e.subject} {...form.register("subject")} />
        </Field>
      </div>
      <Field label={t.message} htmlFor="c-message" required error={errText(dict.errors, e.message?.message)}>
        <Textarea id="c-message" rows={6} aria-invalid={!!e.message} {...form.register("message")} />
      </Field>
      {result?.ok && <FormMessage tone="success">{t.success}</FormMessage>}
      {resultMessage(result, dict.errors, dict.errors.server) && (
        <FormMessage tone="error">{resultMessage(result, dict.errors, dict.errors.server)}</FormMessage>
      )}
      <Button type="submit" disabled={pending} size="lg">
        {pending && <Loader2 className="animate-spin" size={18} />}
        {pending ? dict.common.sending : dict.common.submit}
      </Button>
    </form>
  );
}

function AcademyApplicationFormLive({
  dict,
  groups,
}: {
  dict: Dictionary;
  groups: { id: string; name: string; open: boolean }[];
}) {
  const { form, result, pending, submit } = useActionForm(academyApplicationSchema, academyApplicationAction, {
    player_name: "",
    birth_date: "",
    guardian_name: "",
    phone: "",
    email: "",
    academy_group_id: "",
    preferred_position: "",
    current_club: "",
    notes: "",
    website: "",
  });
  const e = form.formState.errors;
  const t = dict.academy.form;
  return (
    <form onSubmit={submit} noValidate className="relative space-y-4">
      <Honeypot {...form.register("website")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.playerName} htmlFor="a-name" required error={errText(dict.errors, e.player_name?.message)}>
          <Input id="a-name" {...form.register("player_name")} />
        </Field>
        <Field label={t.birthDate} htmlFor="a-birth" required error={errText(dict.errors, e.birth_date?.message)}>
          <Input id="a-birth" type="date" dir="ltr" {...form.register("birth_date")} />
        </Field>
        <Field label={t.guardianName} htmlFor="a-guardian" required error={errText(dict.errors, e.guardian_name?.message)}>
          <Input id="a-guardian" {...form.register("guardian_name")} />
        </Field>
        <Field label={t.phone} htmlFor="a-phone" required error={errText(dict.errors, e.phone?.message)}>
          <Input id="a-phone" type="tel" dir="ltr" {...form.register("phone")} />
        </Field>
        <Field label={t.email} htmlFor="a-email" error={errText(dict.errors, e.email?.message)}>
          <Input id="a-email" type="email" dir="ltr" {...form.register("email")} />
        </Field>
        <Field label={t.group} htmlFor="a-group" error={errText(dict.errors, e.academy_group_id?.message)}>
          <Select id="a-group" {...form.register("academy_group_id")}>
            <option value="">—</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id} disabled={!g.open}>
                {g.name}
                {!g.open ? ` (${dict.academy.closed})` : ""}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t.position} htmlFor="a-pos">
          <Input id="a-pos" {...form.register("preferred_position")} />
        </Field>
        <Field label={t.currentClub} htmlFor="a-club">
          <Input id="a-club" {...form.register("current_club")} />
        </Field>
      </div>
      <Field label={t.notes} htmlFor="a-notes" error={errText(dict.errors, e.notes?.message)}>
        <Textarea id="a-notes" rows={3} {...form.register("notes")} />
      </Field>
      {result?.ok && <FormMessage tone="success">{t.success}</FormMessage>}
      {resultMessage(result, dict.errors, dict.errors.server) && (
        <FormMessage tone="error">{resultMessage(result, dict.errors, dict.errors.server)}</FormMessage>
      )}
      <Button type="submit" disabled={pending} size="lg">
        {pending && <Loader2 className="animate-spin" size={18} />}
        {dict.academy.apply}
      </Button>
    </form>
  );
}

function CommentFormLive({ dict, newsId }: { dict: Dictionary; newsId: string }) {
  const { form, result, pending, submit } = useActionForm(commentSchema, commentAction, {
    news_id: newsId,
    author_name: "",
    body: "",
    website: "",
  });
  const e = form.formState.errors;
  if (result?.ok) {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-success/15 px-4 py-3 text-sm font-bold text-green-300" role="status">
        <CheckCircle2 size={18} /> {dict.news.commentPending}
      </p>
    );
  }
  return (
    <form onSubmit={submit} noValidate className="relative space-y-3">
      <Honeypot {...form.register("website")} />
      <input type="hidden" {...form.register("news_id")} />
      <Field label={dict.news.yourName} htmlFor="cm-name" required error={errText(dict.errors, e.author_name?.message)}>
        <Input id="cm-name" autoComplete="nickname" {...form.register("author_name")} />
      </Field>
      <Field label={dict.news.yourComment} htmlFor="cm-body" required error={errText(dict.errors, e.body?.message)}>
        <Textarea id="cm-body" rows={4} {...form.register("body")} />
      </Field>
      {result && !result.ok && (
        <FormMessage tone="error">{result.error === "closed" ? dict.news.commentsClosed : resultMessage(result, dict.errors, dict.errors.server)}</FormMessage>
      )}
      <Button type="submit" disabled={pending}>
        {pending && <Loader2 className="animate-spin" size={16} />}
        {dict.news.addComment}
      </Button>
    </form>
  );
}

/** Static preview builds cannot run server actions: show a clear note instead of a form that fails. */
export function StaticFormNotice({ text }: { text: string }) {
  return <p role="note" className="rounded-2xl border border-line bg-surface-2 p-5 text-sm text-muted">{text}</p>;
}

export function ContactForm(props: Parameters<typeof ContactFormLive>[0]) {
  return STATIC_PREVIEW ? <StaticFormNotice text={props.dict.common.staticFormNotice} /> : <ContactFormLive {...props} />;
}

export function AcademyApplicationForm(props: Parameters<typeof AcademyApplicationFormLive>[0]) {
  return STATIC_PREVIEW ? <StaticFormNotice text={props.dict.common.staticFormNotice} /> : <AcademyApplicationFormLive {...props} />;
}

export function CommentForm(props: Parameters<typeof CommentFormLive>[0]) {
  return STATIC_PREVIEW ? <StaticFormNotice text={props.dict.common.staticFormNotice} /> : <CommentFormLive {...props} />;
}
