"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { subscribeAction } from "@/app/actions/public";
import { subscribeSchema } from "@/lib/validation/public";
import { STATIC_PREVIEW } from "@/lib/static-preview";

export function NewsletterForm({
  locale,
  labels,
}: {
  locale: "ar" | "en";
  labels: { placeholder: string; submit: string; success: string; sending: string; staticNote: string };
}) {
  if (STATIC_PREVIEW) return <p role="note" className="text-sm text-muted">{labels.staticNote}</p>;
  return <NewsletterFormLive locale={locale} labels={labels} />;
}

function NewsletterFormLive({
  locale,
  labels,
}: {
  locale: "ar" | "en";
  labels: { placeholder: string; submit: string; success: string; sending: string };
}) {
  const [email, setEmail] = useState("");
  const [trap, setTrap] = useState("");
  const [state, setState] = useState<"idle" | "ok" | "error">("idle");
  const [pending, start] = useTransition();

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const input = { email, locale, website: trap };
    if (!subscribeSchema.safeParse(input).success) {
      setState("error");
      return;
    }
    start(async () => {
      const res = await subscribeAction(input).catch(() => ({ ok: false as const }));
      setState(res.ok ? "ok" : "error");
      if (res.ok) setEmail("");
    });
  }

  if (state === "ok") return <p role="status" className="rounded-xl bg-success/15 px-4 py-3 text-sm font-bold text-green-300">{labels.success}</p>;

  return (
    <form onSubmit={onSubmit} className="relative flex gap-2" noValidate>
      <input value={trap} onChange={(e) => setTrap(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden className="absolute -start-[9999px] h-0 w-0" name="website" />
      <label htmlFor="newsletter-email" className="sr-only">{labels.placeholder}</label>
      <input
        id="newsletter-email"
        type="email"
        required
        dir="ltr"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          setState("idle");
        }}
        placeholder={labels.placeholder}
        aria-invalid={state === "error"}
        className="min-w-0 flex-1 rounded-xl border border-line bg-surface-2 px-4 py-2.5 text-sm focus:border-brand focus:outline-none aria-invalid:border-red-500"
      />
      <button type="submit" disabled={pending} className="rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-strong disabled:opacity-60">
        {pending ? <Loader2 size={16} className="animate-spin" /> : labels.submit}
      </button>
    </form>
  );
}
