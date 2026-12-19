import Link from "next/link";
import { Download, Plus, Search } from "lucide-react";
import type { ColumnDef, ResourceDef } from "@/lib/admin/resources";
import { listResource, PAGE_SIZE } from "@/lib/admin/queries";
import { formatDate, formatDateTime } from "@/lib/format";
import { AppImage } from "@/components/ui/app-image";
import { buttonClass } from "@/components/ui/primitives";
import { inputClass } from "@/components/ui/form";
import { AdminHeader, DemoTag, Pager, StatusBadge } from "./ui";
import { RowActions } from "./row-actions";

type SP = Record<string, string | undefined>;

function get(row: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, k) => (acc && typeof acc === "object" ? (acc as Record<string, unknown>)[k] : undefined), row);
}

function Cell({ col, row }: { col: ColumnDef; row: Record<string, unknown> }) {
  if (col.name === "score") {
    const h = row.home_score;
    const a = row.away_score;
    return <span className="font-black tabular-nums">{h === null || h === undefined ? "—" : `${h} - ${a}`}</span>;
  }
  const v = col.path ? get(row, col.path) : row[col.name];
  if (v === null || v === undefined || v === "") return <span className="text-muted">—</span>;
  switch (col.type) {
    case "boolean":
      return v ? <span className="text-green-400">✓</span> : <span className="text-muted">—</span>;
    case "date":
      return <span className="whitespace-nowrap">{formatDate(String(v), "ar")}</span>;
    case "datetime":
      return <span className="whitespace-nowrap text-xs">{formatDateTime(String(v), "ar")}</span>;
    case "badge":
      return <StatusBadge value={String(v)} label={col.options?.find((o) => o.value === v)?.label} />;
    case "image":
      return (
        <span className="relative block h-10 w-10 overflow-hidden rounded-lg bg-surface-2">
          <AppImage src={String(v)} alt="" fill sizes="40px" className="object-cover" />
        </span>
      );
    default:
      if (Array.isArray(v)) return <span>{v.join("، ")}</span>;
      return <span className="line-clamp-2 max-w-md">{String(v)}</span>;
  }
}

export async function ResourceList({ resource, searchParams }: { resource: ResourceDef; searchParams: SP }) {
  const page = Math.max(1, Number(searchParams.page) || 1);
  const filters = Object.fromEntries((resource.filters ?? []).map((f) => [f.name, searchParams[f.name]]));
  const { rows, total } = await listResource(resource, { q: searchParams.q, filters, page, demo: searchParams.demo });
  const canEdit = resource.canEdit !== false;
  const canDelete = resource.canDelete !== false;

  const href = (over: SP) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...searchParams, ...over })) if (v) p.set(k, v);
    const s = p.toString();
    return `/admin/${resource.key}${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <AdminHeader
        title={resource.title}
        description={resource.description}
        actions={
          <>
            {resource.key === "subscribers" && (
              <a href="/admin/export/subscribers" download className={buttonClass("outline")}>
                <Download size={18} /> تصدير CSV
              </a>
            )}
            {resource.canCreate !== false && (
              <Link href={`/admin/${resource.key}/new`} className={buttonClass("primary")}>
                <Plus size={18} /> إضافة {resource.singular}
              </Link>
            )}
          </>
        }
      />
      <form method="get" className="mb-4 flex flex-wrap items-center gap-2" role="search">
        <div className="relative min-w-56 flex-1">
          <Search size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted" />
          <label htmlFor="q" className="sr-only">بحث</label>
          <input id="q" name="q" defaultValue={searchParams.q ?? ""} placeholder="بحث…" className={`${inputClass} ps-9`} />
        </div>
        {(resource.filters ?? []).map((f) => (
          <select key={f.name} name={f.name} defaultValue={searchParams[f.name] ?? ""} aria-label={f.label} className={`${inputClass} w-auto`}>
            <option value="">{f.label}: الكل</option>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        ))}
        {resource.hasDemoFlag && (
          <select name="demo" defaultValue={searchParams.demo ?? ""} aria-label="البيانات التجريبية" className={`${inputClass} w-auto`}>
            <option value="">كل البيانات</option>
            <option value="0">بيانات حقيقية فقط</option>
            <option value="1">بيانات تجريبية فقط</option>
          </select>
        )}
        <button type="submit" className={buttonClass("secondary")}>تصفية</button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b border-line bg-surface-2/60 text-xs text-muted">
            <tr>
              {resource.columns.map((c) => (
                <th key={c.name} scope="col" className="px-4 py-3 text-start font-bold">{c.label}</th>
              ))}
              <th scope="col" className="px-4 py-3 text-end font-bold"><span className="sr-only">إجراءات</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={resource.columns.length + 1} className="px-4 py-16 text-center text-muted">
                  لا توجد عناصر{searchParams.q ? " مطابقة للبحث" : " بعد"}.
                </td>
              </tr>
            )}
            {rows.map((row) => (
              <tr key={String(row.id)} className="border-b border-line/60 last:border-0 hover:bg-white/[0.02]">
                {resource.columns.map((c, i) => (
                  <td key={c.name} className="px-4 py-3 align-middle">
                    {i === resource.columns.findIndex((x) => x.type !== "image") && canEdit ? (
                      <Link href={`/admin/${resource.key}/${row.id}`} className="font-bold hover:text-brand">
                        <Cell col={c} row={row} />
                      </Link>
                    ) : (
                      <Cell col={c} row={row} />
                    )}
                    {i === 0 && row.is_demo === true && <DemoTag />}
                  </td>
                ))}
                <td className="px-4 py-3">
                  <RowActions
                    resourceKey={resource.key}
                    id={String(row.id)}
                    canEdit={canEdit}
                    canDelete={canDelete}
                    quickActions={(resource.quickActions ?? []).map((a) => ({ label: a.label, tone: a.tone }))}
                    deleteLabel={`حذف هذا ${resource.singular}؟ ${resource.softDelete ? "(يمكن استعادته من قاعدة البيانات)" : "لا يمكن التراجع."}`}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} total={total} pageSize={PAGE_SIZE} href={(p) => href({ page: String(p) })} />
    </>
  );
}
