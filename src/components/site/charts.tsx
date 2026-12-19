"use client";

import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

/*
 * Chart colors are fixed, validated categorical slots (dark surface #0c111c):
 * series-1 #338ced / series-2 #e76624 → all CVD & contrast checks pass.
 * The brand color is admin-configurable and therefore never used as a data series.
 */
const SERIES_1 = "#338ced";
const SERIES_2 = "#e76624";
const TEXT_SECONDARY = "#98a2b6";
const GRID = "rgba(255,255,255,0.07)";

function TooltipBox({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-line bg-surface-2 px-3 py-2 text-xs shadow-xl">
      <p className="mb-1 font-bold text-fg">{label}</p>
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2 text-fg">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: p.color }} />
          {p.name}: <b className="tabular-nums">{p.value}</b>
        </p>
      ))}
    </div>
  );
}

export function GoalsPerMatchChart({
  data,
  labels,
  rtl,
}: {
  data: { label: string; scored: number; conceded: number }[];
  labels: { scored: string; conceded: string; title: string; table: string };
  rtl: boolean;
}) {
  return (
    <figure>
      <figcaption className="mb-3 flex flex-wrap items-center gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: SERIES_1 }} />{labels.scored}</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: SERIES_2 }} />{labels.conceded}</span>
      </figcaption>
      <div className="h-72 w-full" dir="ltr">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rtl ? [...data].reverse() : data} barGap={2} barCategoryGap="28%" margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="label" tick={{ fill: TEXT_SECONDARY, fontSize: 11 }} tickLine={false} axisLine={{ stroke: GRID }} interval="preserveStartEnd" />
            <YAxis allowDecimals={false} tick={{ fill: TEXT_SECONDARY, fontSize: 11 }} tickLine={false} axisLine={false} orientation={rtl ? "right" : "left"} />
            <Tooltip content={<TooltipBox />} cursor={{ fill: "rgba(255,255,255,0.05)" }} />
            <Bar dataKey="scored" name={labels.scored} fill={SERIES_1} radius={[4, 4, 0, 0]} maxBarSize={18} />
            <Bar dataKey="conceded" name={labels.conceded} fill={SERIES_2} radius={[4, 4, 0, 0]} maxBarSize={18} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-xs font-bold text-muted hover:text-fg">{labels.table}</summary>
        <table className="mt-2 w-full text-xs">
          <thead>
            <tr className="text-muted"><th className="py-1 text-start">{labels.title}</th><th>{labels.scored}</th><th>{labels.conceded}</th></tr>
          </thead>
          <tbody>
            {data.map((d, i) => (
              <tr key={i} className="border-t border-line/50 text-center tabular-nums"><td className="py-1 text-start">{d.label}</td><td>{d.scored}</td><td>{d.conceded}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

export function LeaderboardChart({ data, valueLabel, rtl }: { data: { name: string; value: number }[]; valueLabel: string; rtl: boolean }) {
  const height = Math.max(160, data.length * 38);
  return (
    <div style={{ height }} className="w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: rtl ? 8 : 36, left: rtl ? 36 : 8, bottom: 0 }} barCategoryGap="30%">
          <XAxis type="number" hide reversed={rtl} allowDecimals={false} />
          <YAxis type="category" dataKey="name" width={130} tick={{ fill: "#f3f5fa", fontSize: 12 }} tickLine={false} axisLine={false} orientation={rtl ? "right" : "left"} />
          <Tooltip content={<TooltipBox />} cursor={{ fill: "rgba(255,255,255,0.05)" }} />
          <Bar dataKey="value" name={valueLabel} radius={rtl ? [4, 0, 0, 4] : [0, 4, 4, 0]} maxBarSize={20}>
            {data.map((d) => (
              <Cell key={d.name} fill={SERIES_1} />
            ))}
            <LabelList dataKey="value" position="right" fill="#f3f5fa" fontSize={12} fontWeight={700} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
