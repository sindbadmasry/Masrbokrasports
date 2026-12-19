"use client";

import { inputClass } from "@/components/ui/form";
import { OrderedSettings } from "./settings-forms";

const HOME_LABELS: Record<string, string> = {
  hero: "السلايدر الرئيسي", latest_news: "آخر الأخبار", match_center: "مركز المباريات والعد التنازلي", team_stats: "إحصائيات الفريق",
  featured_players: "اللاعبون المميزون", media: "المركز الإعلامي", standings: "جدول الترتيب", poll: "التصويت", sponsors: "الرعاة",
};

export function HomepageOrdered({ initial, comps }: { initial: Record<string, unknown>; comps: { value: string; label: string }[] }) {
  return (
    <OrderedSettings
      settingsKey="homepage"
      listKey="sections"
      initial={initial}
      labels={HOME_LABELS}
      extra={(value, set) => (
        <div className="mb-4 grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="hp-hero" className="block text-sm font-bold">عدد أخبار السلايدر</label>
            <input id="hp-hero" type="number" min={1} max={8} dir="ltr" value={String(value.hero_count ?? 5)} onChange={(e) => set("hero_count", Number(e.target.value))} className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="hp-comp" className="block text-sm font-bold">البطولة المعروضة في جدول الترتيب</label>
            <select id="hp-comp" value={String(value.featured_competition_id ?? "")} onChange={(e) => set("featured_competition_id", e.target.value || null)} className={`${inputClass} appearance-auto`}>
              <option value="">تلقائي (دوري الموسم الحالي)</option>
              {comps.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
        </div>
      )}
    />
  );
}
