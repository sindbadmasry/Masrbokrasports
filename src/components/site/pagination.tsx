import Link from "next/link";
import { cn } from "@/lib/utils";

export function Pagination({
  page,
  total,
  pageSize,
  hrefFor,
  labels,
}: {
  page: number;
  total: number;
  pageSize: number;
  hrefFor: (page: number) => string;
  labels: { previous: string; next: string; page: string };
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 2);
  return (
    <nav aria-label={labels.page} className="mt-10 flex flex-wrap items-center justify-center gap-2">
      {page > 1 && (
        <Link href={hrefFor(page - 1)} className="rounded-xl border border-line px-4 py-2 text-sm font-bold hover:border-brand" rel="prev">
          {labels.previous}
        </Link>
      )}
      {nums.map((n, i) => (
        <span key={n} className="flex items-center gap-2">
          {i > 0 && n - nums[i - 1] > 1 && <span className="text-muted">…</span>}
          <Link
            href={hrefFor(n)}
            aria-current={n === page ? "page" : undefined}
            className={cn("grid h-10 min-w-10 place-items-center rounded-xl border px-3 text-sm font-bold", n === page ? "border-brand bg-brand text-white" : "border-line hover:border-brand")}
          >
            {n}
          </Link>
        </span>
      ))}
      {page < pages && (
        <Link href={hrefFor(page + 1)} className="rounded-xl border border-line px-4 py-2 text-sm font-bold hover:border-brand" rel="next">
          {labels.next}
        </Link>
      )}
    </nav>
  );
}
