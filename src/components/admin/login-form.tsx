"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogIn } from "lucide-react";
import { loginAction } from "@/app/admin/actions/auth";
import { Field, Input } from "@/components/ui/form";
import { Button } from "@/components/ui/primitives";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setError(null);
    start(async () => {
      const res = await loginAction({ email: String(fd.get("email") ?? ""), password: String(fd.get("password") ?? "") });
      if (!res.ok) return setError(res.error ?? "تعذر تسجيل الدخول");
      router.replace("/admin");
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <Field label="البريد الإلكتروني" htmlFor="email" required>
        <Input id="email" name="email" type="email" autoComplete="username" dir="ltr" required />
      </Field>
      <Field label="كلمة المرور" htmlFor="password" required>
        <Input id="password" name="password" type="password" autoComplete="current-password" dir="ltr" required minLength={6} />
      </Field>
      {error && (
        <p role="alert" className="rounded-xl bg-danger/15 px-4 py-3 text-sm font-bold text-red-300">
          {error}
        </p>
      )}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? <Loader2 size={18} className="animate-spin" /> : <LogIn size={18} />}
        دخول
      </Button>
    </form>
  );
}
