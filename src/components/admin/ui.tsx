import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function AdminHeader({ title, description, actions, back }: { title: string; description?: string; actions?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {back && (
          <Link href={back.href} className="mb-2 inline-flex items-center gap-1 text-sm font-bold text-muted hover:text-fg">
            <ChevronRight size={16} /> {back.label}
          </Link>
        )}
        <h1 className="text-2xl font-black sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Panel({ id, title, children, className, actions }: { id?: string; title?: string; children: ReactNode; className?: string; actions?: ReactNode }) {
  return (
    <section id={id} className={cn("scroll-mt-6 rounded-2xl border border-line bg-surface p-5", className)}>
      {(title || actions) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-lg font-black">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

const TONES: Record<string, string> = {
  published: "bg-green-500/15 text-green-300",
  approved: "bg-green-500/15 text-green-300",
  accepted: "bg-green-500/15 text-green-300",
  active: "bg-green-500/15 text-green-300",
  full_time: "bg-white/10 text-fg",
  live: "bg-red-500/20 text-red-300",
  half_time: "bg-amber-500/20 text-amber-300",
  draft: "bg-white/10 text-muted",
  pending: "bg-amber-500/20 text-amber-300",
  new: "bg-sky-500/20 text-sky-300",
  in_review: "bg-amber-500/20 text-amber-300",
  rejected: "bg-red-500/15 text-red-300",
  spam: "bg-red-500/15 text-red-300",
  cancelled: "bg-red-500/15 text-red-300",
  injured: "bg-red-500/15 text-red-300",
  suspended: "bg-amber-500/20 text-amber-300",
  postponed: "bg-amber-500/20 text-amber-300",
};

export function StatusBadge({ value, label }: { value: string; label?: string }) {
  return <span className={cn("inline-block rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap", TONES[value] ?? "bg-white/8 text-fg/80")}>{label ?? value}</span>;
}

export function Pager({ page, total, pageSize, href }: { page: number; total: number; pageSize: number; href: (p: number) => string }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <nav aria-label="الصفحات" className="mt-4 flex items-center justify-between text-sm">
      <span className="text-muted">
        صفحة {page} من {pages} — {total} عنصر
      </span>
      <div className="flex gap-2">
        {page > 1 && (
          <Link href={href(page - 1)} className="flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 font-bold hover:border-white/30">
            <ChevronRight size={16} /> السابق
          </Link>
        )}
        {page < pages && (
          <Link href={href(page + 1)} className="flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 font-bold hover:border-white/30">
            التالي <ChevronLeft size={16} />
          </Link>
        )}
      </div>
    </nav>
  );
}

export function DemoTag() {
  return <span className="ms-2 rounded bg-accent/20 px-1.5 py-0.5 text-[10px] font-black text-accent">DEMO</span>;
}
