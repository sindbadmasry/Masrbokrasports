"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Calculator, CheckCircle2, Loader2, Minus, Plus, Save, Trash2 } from "lucide-react";
import {
  addEventAction,
  deleteEventAction,
  saveLineupAction,
  saveStatsAction,
  syncScoreFromEventsAction,
  updateMatchLiveAction,
} from "@/app/admin/actions/match";
import { FORMATIONS, formationSlots, isFormation } from "@/lib/domain/formations";
import { OPTIONS } from "@/lib/admin/resources";
import type { Tables } from "@/types/database";
import { inputClass } from "@/components/ui/form";
import { Button } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export interface PlayerOption {
  id: string;
  label: string;
  number: number | null;
  position: string;
}
type Result = { ok: boolean; error?: string };

function useAction() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = (fn: () => Promise<Result>, success = "تم الحفظ") =>
    start(async () => {
      setMsg(null);
      const res = await fn();
      setMsg(res.ok ? { ok: true, text: success } : { ok: false, text: res.error ?? "تعذر التنفيذ" });
      if (res.ok) router.refresh();
    });
  const status = msg && (
    <p role={msg.ok ? "status" : "alert"} className={cn("flex items-center gap-1.5 text-sm font-bold", msg.ok ? "text-green-300" : "text-red-300")}>
      {msg.ok && <CheckCircle2 size={16} />} {msg.text}
    </p>
  );
  return { pending, run, status };
}

const small = cn(inputClass, "px-2 py-1.5");

function Section({ title, children, actions }: { title: string; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-black">{title}</h3>
        {actions}
      </div>
      {children}
    </section>
  );
}

/* ---------------------------------------------------------------- Live control */

export function MatchLiveControl({
  matchId,
  status,
  minute,
  homeScore,
  awayScore,
  homeName,
  awayName,
}: {
  matchId: string;
  status: string;
  minute: number | null;
  homeScore: number | null;
  awayScore: number | null;
  homeName: string;
  awayName: string;
}) {
  const { pending, run, status: msg } = useAction();
  const [min, setMin] = useState(String(minute ?? ""));
  const steps = [
    { label: "بدء المباراة", patch: { status: "live" as const, live_minute: 1 } },
    { label: "استراحة", patch: { status: "half_time" as const } },
    { label: "الشوط الثاني", patch: { status: "live" as const, live_minute: 46 } },
    { label: "نهاية المباراة", patch: { status: "full_time" as const } },
    { label: "تأجيل", patch: { status: "postponed" as const } },
    { label: "إلغاء", patch: { status: "cancelled" as const } },
  ];
  const statusLabel = OPTIONS.matchStatus.find((o) => o.value === status)?.label ?? status;
  const score = (side: "home" | "away", delta: number) => {
    const current = side === "home" ? (homeScore ?? 0) : (awayScore ?? 0);
    const next = Math.max(0, current + delta);
    run(() => updateMatchLiveAction(matchId, side === "home" ? { home_score: next } : { away_score: next }), "تم تحديث النتيجة");
  };

  return (
    <Section
      title="التحكم المباشر"
      actions={
        <span className={cn("rounded-full px-3 py-1 text-xs font-black", status === "live" ? "bg-red-500/20 text-red-300" : "bg-white/10")}>
          {statusLabel}
          {status === "live" && minute ? ` · ${minute}'` : ""}
        </span>
      }
    >
      <div className="grid items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
        {(["home", "away"] as const).map((side, i) => (
          <div key={side} className={cn("flex items-center gap-3", i === 0 ? "sm:order-1 sm:justify-start" : "sm:order-3 sm:justify-end")}>
            <span className="flex-1 truncate font-black sm:flex-none">{side === "home" ? homeName : awayName}</span>
            <button type="button" disabled={pending} onClick={() => score(side, -1)} aria-label="إنقاص هدف" className="grid h-9 w-9 place-items-center rounded-lg border border-line hover:bg-white/5">
              <Minus size={16} />
            </button>
            <span className="w-8 text-center text-3xl font-black tabular-nums">{(side === "home" ? homeScore : awayScore) ?? "–"}</span>
            <button type="button" disabled={pending} onClick={() => score(side, 1)} aria-label="إضافة هدف" className="grid h-9 w-9 place-items-center rounded-lg bg-brand text-white">
              <Plus size={16} />
            </button>
          </div>
        ))}
        <div className="flex items-center justify-center gap-2 sm:order-2">
          <label htmlFor="live-minute" className="text-sm text-muted">الدقيقة</label>
          <input id="live-minute" type="number" min={0} max={150} value={min} onChange={(e) => setMin(e.target.value)} className={cn(small, "w-20 text-center")} dir="ltr" />
          <Button type="button" size="sm" variant="secondary" disabled={pending} onClick={() => run(() => updateMatchLiveAction(matchId, { live_minute: min === "" ? null : Number(min) }))}>
            تحديث
          </Button>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {steps.map((s) => (
          <Button key={s.label} type="button" size="sm" variant={s.patch.status === status ? "primary" : "outline"} disabled={pending} onClick={() => run(() => updateMatchLiveAction(matchId, s.patch), `تم: ${s.label}`)}>
            {s.label}
          </Button>
        ))}
        <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => run(() => syncScoreFromEventsAction(matchId), "تم حساب النتيجة من الأحداث")}>
          <Calculator size={16} /> حساب النتيجة من الأحداث
        </Button>
        {pending && <Loader2 size={18} className="animate-spin text-muted" />}
        {msg}
      </div>
      <p className="mt-3 text-xs text-muted">تُنشأ إشعارات للجمهور تلقائيًا عند بدء المباراة ونهايتها. صفحة المباراة تتحدث تلقائيًا كل 20 ثانية أثناء البث المباشر.</p>
    </Section>
  );
}

/* ---------------------------------------------------------------- Events */

const EVENT_TYPES = [
  ["goal", "هدف"],
  ["penalty_goal", "هدف من ركلة جزاء"],
  ["own_goal", "هدف عكسي"],
  ["penalty_missed", "ركلة جزاء ضائعة"],
  ["yellow_card", "بطاقة صفراء"],
  ["second_yellow", "إنذار ثانٍ"],
  ["red_card", "بطاقة حمراء"],
  ["substitution", "تبديل"],
  ["var", "تقنية الفيديو VAR"],
  ["injury", "إصابة"],
  ["note", "ملاحظة"],
  ["kickoff", "بداية المباراة"],
  ["half_time", "نهاية الشوط الأول"],
  ["second_half", "بداية الشوط الثاني"],
  ["full_time", "نهاية المباراة"],
] as const;
const TEAMLESS = new Set(["kickoff", "half_time", "second_half", "full_time"]);

type TeamInfo = { id: string; name: string; own: boolean; formation: string | null; side: "home" | "away" };

function PlayerPicker({
  id,
  own,
  players,
  value,
  name,
  onChange,
  placeholder,
}: {
  id: string;
  own: boolean;
  players: PlayerOption[];
  value: string;
  name: string;
  onChange: (v: { id: string; name: string }) => void;
  placeholder: string;
}) {
  if (own)
    return (
      <select id={id} value={value} onChange={(e) => onChange({ id: e.target.value, name: "" })} className={small}>
        <option value="">— {placeholder} —</option>
        {players.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </select>
    );
  return <input id={id} value={name} onChange={(e) => onChange({ id: "", name: e.target.value })} placeholder={placeholder} className={small} maxLength={80} />;
}

export function EventsEditor({
  matchId,
  teams,
  ownPlayers,
  events,
}: {
  matchId: string;
  teams: TeamInfo[];
  ownPlayers: PlayerOption[];
  events: Tables<"match_events">[];
}) {
  const { pending, run, status } = useAction();
  const empty = { type: "goal", minute: "", extra_minute: "", team_id: teams[0].id, player_id: "", player_name: "", related_player_id: "", related_player_name: "", detail_ar: "", detail_en: "" };
  const [e, setE] = useState(empty);
  const team = teams.find((t) => t.id === e.team_id);
  const playerName = (id: string | null, fallback: string | null) => (id ? (ownPlayers.find((p) => p.id === id)?.label ?? "—") : fallback || "");
  const teamName = (id: string | null) => teams.find((t) => t.id === id)?.name ?? "";
  const typeLabel = (t: string) => EVENT_TYPES.find(([v]) => v === t)?.[1] ?? t;
  const relatedLabel = e.type === "substitution" ? "اللاعب الخارج" : e.type === "goal" ? "صانع الهدف" : null;

  const add = () =>
    run(async () => {
      const res = await addEventAction(matchId, { ...e, minute: Number(e.minute) });
      if (res.ok) setE({ ...empty, team_id: e.team_id, minute: e.minute });
      return res;
    }, "تمت إضافة الحدث");

  return (
    <Section title="أحداث المباراة">
      <div className="grid gap-2 rounded-xl border border-line bg-surface-2/50 p-3 sm:grid-cols-2 lg:grid-cols-6">
        <label className="sr-only" htmlFor="ev-type">نوع الحدث</label>
        <select id="ev-type" value={e.type} onChange={(x) => setE({ ...e, type: x.target.value })} className={cn(small, "lg:col-span-2")}>
          {EVENT_TYPES.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
        <div className="flex gap-1">
          <input aria-label="الدقيقة" type="number" min={0} max={150} placeholder="الدقيقة" value={e.minute} onChange={(x) => setE({ ...e, minute: x.target.value })} className={small} dir="ltr" />
          <input aria-label="وقت بدل ضائع" type="number" min={0} max={30} placeholder="+" value={e.extra_minute} onChange={(x) => setE({ ...e, extra_minute: x.target.value })} className={cn(small, "w-16")} dir="ltr" />
        </div>
        {!TEAMLESS.has(e.type) && (
          <>
            <label className="sr-only" htmlFor="ev-team">الفريق</label>
            <select id="ev-team" value={e.team_id} onChange={(x) => setE({ ...e, team_id: x.target.value, player_id: "", player_name: "", related_player_id: "", related_player_name: "" })} className={small}>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            <PlayerPicker
              id="ev-player"
              own={!!team?.own}
              players={ownPlayers}
              value={e.player_id}
              name={e.player_name}
              onChange={(v) => setE({ ...e, player_id: v.id, player_name: v.name })}
              placeholder={e.type === "substitution" ? "اللاعب الداخل" : "اللاعب"}
            />
            {relatedLabel && (
              <PlayerPicker
                id="ev-related"
                own={!!team?.own}
                players={ownPlayers}
                value={e.related_player_id}
                name={e.related_player_name}
                onChange={(v) => setE({ ...e, related_player_id: v.id, related_player_name: v.name })}
                placeholder={relatedLabel}
              />
            )}
          </>
        )}
        <input aria-label="تفاصيل (عربي)" placeholder="تفاصيل (اختياري)" value={e.detail_ar} onChange={(x) => setE({ ...e, detail_ar: x.target.value })} className={cn(small, "lg:col-span-2")} maxLength={200} />
        <input aria-label="Details (English)" placeholder="Details (optional)" dir="ltr" value={e.detail_en} onChange={(x) => setE({ ...e, detail_en: x.target.value })} className={cn(small, "lg:col-span-2")} maxLength={200} />
        <Button type="button" size="sm" disabled={pending || e.minute === ""} onClick={add} className="lg:col-span-2">
          {pending ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} إضافة الحدث
        </Button>
      </div>
      {e.type === "own_goal" && <p className="mt-2 text-xs text-amber-300">في الهدف العكسي اختر فريق اللاعب الذي سجل في مرماه؛ يُحتسب الهدف للخصم.</p>}
      <div className="mt-2 min-h-6">{status}</div>
      {events.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">لا توجد أحداث مسجلة بعد.</p>
      ) : (
        <ul className="mt-2 divide-y divide-line/60">
          {events.map((ev) => (
            <li key={ev.id} className="flex flex-wrap items-center gap-3 py-2 text-sm">
              <span className="w-14 font-black tabular-nums text-accent" dir="ltr">
                {ev.minute}&apos;{ev.extra_minute ? `+${ev.extra_minute}` : ""}
              </span>
              <span className="font-bold">{typeLabel(ev.type)}</span>
              <span className="text-muted">{teamName(ev.team_id)}</span>
              <span className="flex-1">
                {playerName(ev.player_id, ev.player_name)}
                {(ev.related_player_id || ev.related_player_name) && <span className="text-muted"> ← {playerName(ev.related_player_id, ev.related_player_name)}</span>}
                {ev.detail_ar && <span className="text-muted"> · {ev.detail_ar}</span>}
              </span>
              <button
                type="button"
                disabled={pending}
                onClick={() => window.confirm("حذف هذا الحدث؟") && run(() => deleteEventAction(matchId, ev.id), "تم حذف الحدث")}
                aria-label="حذف الحدث"
                className="grid h-8 w-8 place-items-center rounded-lg text-red-300 hover:bg-red-500/10"
              >
                <Trash2 size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

/* ---------------------------------------------------------------- Lineups */

type Row = {
  key: string;
  player_id: string;
  player_name: string;
  shirt_number: string;
  position_code: string;
  slot: string;
  is_starter: boolean;
  is_captain: boolean;
  minutes_played: string;
  rating: string;
};

const toRow = (l: Tables<"match_lineups">): Row => ({
  key: l.id,
  player_id: l.player_id ?? "",
  player_name: l.player_name ?? "",
  shirt_number: l.shirt_number?.toString() ?? "",
  position_code: l.position_code ?? "",
  slot: l.slot?.toString() ?? "",
  is_starter: l.is_starter,
  is_captain: l.is_captain,
  minutes_played: l.minutes_played?.toString() ?? "",
  rating: l.rating?.toString() ?? "",
});

export function LineupEditor({
  matchId,
  team,
  ownPlayers,
  rows: initialRows,
}: {
  matchId: string;
  team: TeamInfo;
  ownPlayers: PlayerOption[] | null;
  rows: Tables<"match_lineups">[];
}) {
  const { pending, run, status } = useAction();
  const [formation, setFormation] = useState(team.formation ?? "");
  const [rows, setRows] = useState<Row[]>(() => initialRows.map(toRow));
  const slots = isFormation(formation) ? formationSlots(formation) : [];
  const update = (key: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const addRow = (starter: boolean) =>
    setRows((rs) => [
      ...rs,
      { key: crypto.randomUUID(), player_id: "", player_name: "", shirt_number: "", position_code: "", slot: "", is_starter: starter, is_captain: false, minutes_played: "", rating: "" },
    ]);
  const fillFromSlots = () => {
    // Pre-create 11 starter rows matching the formation slots.
    const starters = slots.map<Row>((s) => {
      const existing = rows.find((r) => r.is_starter && r.slot === String(s.slot));
      return existing ?? { key: crypto.randomUUID(), player_id: "", player_name: "", shirt_number: "", position_code: s.code, slot: String(s.slot), is_starter: true, is_captain: false, minutes_played: "", rating: "" };
    });
    setRows([...starters, ...rows.filter((r) => !r.is_starter)]);
  };
  const starters = rows.filter((r) => r.is_starter);

  const save = () =>
    run(
      () =>
        saveLineupAction(
          matchId,
          team.id,
          formation || null,
          rows.map((r) => ({
            player_id: r.player_id || null,
            player_name: r.player_name || null,
            shirt_number: r.shirt_number,
            position_code: r.position_code || null,
            slot: r.is_starter ? r.slot : null,
            is_starter: r.is_starter,
            is_captain: r.is_captain,
            minutes_played: r.minutes_played,
            rating: r.rating,
          })),
        ),
      "تم حفظ التشكيلة",
    );

  const renderRow = (r: Row) => (
    <tr key={r.key} className="border-b border-line/50 last:border-0">
      {r.is_starter && (
        <td className="p-1">
          <select
            aria-label="المركز في الخطة"
            value={r.slot}
            onChange={(e) => update(r.key, { slot: e.target.value, position_code: slots.find((s) => String(s.slot) === e.target.value)?.code ?? r.position_code })}
            className={cn(small, "w-28")}
          >
            <option value="">—</option>
            {slots.map((s) => (
              <option key={s.slot} value={s.slot}>
                {s.slot + 1}. {s.code}
              </option>
            ))}
          </select>
        </td>
      )}
      {!r.is_starter && <td className="p-1 text-center text-xs text-muted">بديل</td>}
      <td className="p-1">
        {ownPlayers ? (
          <select
            aria-label="اللاعب"
            value={r.player_id}
            onChange={(e) => {
              const p = ownPlayers.find((x) => x.id === e.target.value);
              update(r.key, { player_id: e.target.value, shirt_number: p?.number?.toString() ?? r.shirt_number, position_code: r.position_code || p?.position || "" });
            }}
            className={cn(small, "min-w-40")}
          >
            <option value="">— اختر —</option>
            {ownPlayers.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
        ) : (
          <input aria-label="اسم اللاعب" value={r.player_name} onChange={(e) => update(r.key, { player_name: e.target.value })} className={cn(small, "min-w-36")} maxLength={80} />
        )}
      </td>
      <td className="p-1"><input aria-label="الرقم" type="number" min={1} max={99} value={r.shirt_number} onChange={(e) => update(r.key, { shirt_number: e.target.value })} className={cn(small, "w-20")} dir="ltr" /></td>
      <td className="p-1"><input aria-label="الدقائق" type="number" min={0} max={150} value={r.minutes_played} onChange={(e) => update(r.key, { minutes_played: e.target.value })} className={cn(small, "w-20")} dir="ltr" /></td>
      <td className="p-1"><input aria-label="التقييم" type="number" min={0} max={10} step={0.1} value={r.rating} onChange={(e) => update(r.key, { rating: e.target.value })} className={cn(small, "w-20")} dir="ltr" /></td>
      <td className="p-1 text-center">
        <input aria-label="قائد" type="checkbox" checked={r.is_captain} onChange={(e) => setRows((rs) => rs.map((x) => ({ ...x, is_captain: x.key === r.key ? e.target.checked : e.target.checked ? false : x.is_captain })))} className="accent-[var(--brand)]" />
      </td>
      <td className="p-1">
        <button type="button" onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))} aria-label="إزالة" className="grid h-8 w-8 place-items-center rounded-lg text-red-300 hover:bg-red-500/10">
          <Trash2 size={14} />
        </button>
      </td>
    </tr>
  );

  return (
    <Section
      title={`تشكيلة ${team.name}`}
      actions={
        <div className="flex items-center gap-2">
          <label htmlFor={`formation-${team.id}`} className="text-sm text-muted">الخطة</label>
          <select id={`formation-${team.id}`} value={formation} onChange={(e) => setFormation(e.target.value)} className={cn(small, "w-28")} dir="ltr">
            <option value="">—</option>
            {FORMATIONS.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
          {slots.length > 0 && starters.length < 11 && (
            <Button type="button" size="sm" variant="ghost" onClick={fillFromSlots}>تجهيز 11 مركزًا</Button>
          )}
        </div>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="p-1 text-start font-bold">المركز</th>
              <th className="p-1 text-start font-bold">اللاعب</th>
              <th className="p-1 text-start font-bold">#</th>
              <th className="p-1 text-start font-bold">دقائق</th>
              <th className="p-1 text-start font-bold">تقييم</th>
              <th className="p-1 font-bold">قائد</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {starters.map(renderRow)}
            {rows.filter((r) => !r.is_starter).map(renderRow)}
          </tbody>
        </table>
        {rows.length === 0 && <p className="py-4 text-center text-sm text-muted">لم تُسجل التشكيلة بعد. اختر الخطة ثم «تجهيز 11 مركزًا».</p>}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => addRow(true)} disabled={starters.length >= 11}>
          <Plus size={16} /> لاعب أساسي ({starters.length}/11)
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => addRow(false)}>
          <Plus size={16} /> لاعب بديل
        </Button>
        <Button type="button" size="sm" onClick={save} disabled={pending}>
          {pending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} حفظ التشكيلة
        </Button>
        {status}
      </div>
    </Section>
  );
}

/* ---------------------------------------------------------------- Statistics */

const STAT_FIELDS = [
  ["possession", "الاستحواذ %"],
  ["shots", "التسديدات"],
  ["shots_on_target", "على المرمى"],
  ["corners", "الركنيات"],
  ["fouls", "الأخطاء"],
  ["passes", "التمريرات"],
  ["pass_accuracy", "دقة التمرير %"],
  ["yellow_cards", "البطاقات الصفراء"],
  ["red_cards", "البطاقات الحمراء"],
  ["offsides", "التسلل"],
] as const;

export function StatsEditor({
  matchId,
  homeName,
  awayName,
  home,
  away,
}: {
  matchId: string;
  homeName: string;
  awayName: string;
  home: Tables<"match_statistics"> | null;
  away: Tables<"match_statistics"> | null;
}) {
  const { pending, run, status } = useAction();
  const init = (s: Tables<"match_statistics"> | null) => Object.fromEntries(STAT_FIELDS.map(([k]) => [k, s?.[k]?.toString() ?? ""])) as Record<string, string>;
  const [h, setH] = useState(() => init(home));
  const [a, setA] = useState(() => init(away));

  return (
    <Section title="إحصائيات المباراة">
      <div className="overflow-x-auto">
        <table className="w-full max-w-2xl text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="p-1 text-start font-bold">{homeName}</th>
              <th className="p-1 text-center font-bold">الإحصائية</th>
              <th className="p-1 text-end font-bold">{awayName}</th>
            </tr>
          </thead>
          <tbody>
            {STAT_FIELDS.map(([k, label]) => (
              <tr key={k}>
                <td className="p-1">
                  <input aria-label={`${label} — ${homeName}`} type="number" min={0} value={h[k]} onChange={(e) => setH({ ...h, [k]: e.target.value })} onBlur={() => k === "possession" && h[k] !== "" && a[k] === "" && setA({ ...a, possession: String(100 - Number(h[k])) })} className={cn(small, "w-24")} dir="ltr" />
                </td>
                <td className="p-1 text-center font-bold">{label}</td>
                <td className="p-1 text-end">
                  <input aria-label={`${label} — ${awayName}`} type="number" min={0} value={a[k]} onChange={(e) => setA({ ...a, [k]: e.target.value })} className={cn(small, "ms-auto w-24")} dir="ltr" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button type="button" size="sm" disabled={pending} onClick={() => run(() => saveStatsAction(matchId, { home: h, away: a }), "تم حفظ الإحصائيات")}>
          {pending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} حفظ الإحصائيات
        </Button>
        {status}
      </div>
    </Section>
  );
}
