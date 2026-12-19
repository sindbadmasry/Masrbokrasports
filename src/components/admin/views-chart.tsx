"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const SERIES = "#338ced";

/** Daily page views (single series → no legend; values in tooltip and table fallback). */
export function ViewsChart({ data }: { data: { day: string; label: string; views: number }[] }) {
  return (
    <div>
      <div className="h-56 w-full" dir="ltr">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="25%">
            <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
            <XAxis dataKey="label" reversed tick={{ fill: "#8b95a7", fontSize: 11 }} tickLine={false} axisLine={{ stroke: "rgba(255,255,255,0.12)" }} interval="preserveStartEnd" />
            <YAxis orientation="right" allowDecimals={false} tick={{ fill: "#8b95a7", fontSize: 11 }} tickLine={false} axisLine={false} width={36} />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,0.05)" }}
              content={({ active, payload }) =>
                active && payload?.length ? (
                  <div className="rounded-lg border border-line bg-surface-2 px-3 py-2 text-xs shadow-xl" dir="rtl">
                    <p className="font-bold">{(payload[0].payload as { label: string }).label}</p>
                    <p className="mt-0.5 text-muted">
                      المشاهدات: <b className="text-fg tabular-nums">{payload[0].value as number}</b>
                    </p>
                  </div>
                ) : null
              }
            />
            <Bar dataKey="views" name="المشاهدات" fill={SERIES} radius={[4, 4, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-2 text-xs">
        <summary className="cursor-pointer text-muted">عرض البيانات كجدول</summary>
        <table className="mt-2 w-full">
          <tbody>
            {data.map((d) => (
              <tr key={d.day} className="border-t border-line/50">
                <td className="py-1">{d.label}</td>
                <td className="py-1 text-end tabular-nums">{d.views}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
