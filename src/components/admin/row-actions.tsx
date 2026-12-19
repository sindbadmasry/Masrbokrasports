"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import { deleteResourceAction, quickActionResourceAction } from "@/app/admin/actions/resources";
import { cn } from "@/lib/utils";

export function RowActions({
  resourceKey,
  id,
  canEdit,
  canDelete,
  quickActions,
  deleteLabel,
}: {
  resourceKey: string;
  id: string;
  canEdit: boolean;
  canDelete: boolean;
  quickActions: { label: string; tone?: string }[];
  deleteLabel: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      setError(null);
      const res = await fn();
      if (!res.ok) setError(res.error ?? "تعذر التنفيذ");
      else router.refresh();
    });

  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      {pending && <Loader2 size={16} className="animate-spin text-muted" />}
      {quickActions.map((a, i) => (
        <button
          key={a.label}
          type="button"
          disabled={pending}
          onClick={() => run(() => quickActionResourceAction(resourceKey, id, i))}
          className={cn(
            "rounded-lg border px-2.5 py-1 text-xs font-bold disabled:opacity-50",
            a.tone === "success" && "border-green-500/40 text-green-300 hover:bg-green-500/10",
            a.tone === "danger" && "border-red-500/40 text-red-300 hover:bg-red-500/10",
            (!a.tone || a.tone === "neutral") && "border-line hover:bg-white/5",
          )}
        >
          {a.label}
        </button>
      ))}
      {canEdit && (
        <Link href={`/admin/${resourceKey}/${id}`} className="grid h-8 w-8 place-items-center rounded-lg border border-line hover:border-white/30" aria-label="تعديل" title="تعديل">
          <Pencil size={15} />
        </Link>
      )}
      {canDelete && (
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (window.confirm(deleteLabel)) run(() => deleteResourceAction(resourceKey, id));
          }}
          className="grid h-8 w-8 place-items-center rounded-lg border border-line text-red-300 hover:border-red-500/50 disabled:opacity-50"
          aria-label="حذف"
          title="حذف"
        >
          <Trash2 size={15} />
        </button>
      )}
      {error && (
        <p role="alert" className="w-full text-end text-xs font-bold text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
