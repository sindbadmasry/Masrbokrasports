import type { Metadata } from "next";
import { requirePagePermission } from "@/lib/auth/session";
import { getSiteSettings, isDemoDataPresent } from "@/lib/settings";
import { getServerClient } from "@/lib/supabase/server";
import { AdminHeader, Panel } from "@/components/admin/ui";
import { DemoDataPanel, OrderedSettings, SettingsSection } from "@/components/admin/settings-forms";
import { HomepageOrdered } from "@/components/admin/homepage-settings";

export const metadata: Metadata = { title: "الإعدادات" };

const NAV_LABELS: Record<string, string> = {
  home: "الرئيسية", news: "الأخبار", matches: "المباريات", team: "الفريق", competitions: "البطولات",
  stats: "الإحصائيات", media: "المركز الإعلامي", academy: "الأكاديمية", history: "التاريخ والإنجازات", contact: "تواصل معنا",
};

export default async function SettingsPage() {
  await requirePagePermission("settings.manage");
  const db = await getServerClient();
  const [s, demo, { data: comps }] = await Promise.all([
    getSiteSettings(),
    isDemoDataPresent(),
    db.from("competitions").select("id, name_ar, season:seasons(name)").is("deleted_at", null).order("created_at", { ascending: false }),
  ]);

  return (
    <>
      <AdminHeader title="الإعدادات" description="هوية النادي والألوان واللغة والقوائم وأقسام الصفحة الرئيسية — تُطبق فورًا على الموقع دون تعديل الكود." />
      <nav aria-label="أقسام الإعدادات" className="scrollbar-none mb-6 flex gap-2 overflow-x-auto text-sm">
        {[["identity", "الهوية"], ["theme", "الألوان والخطوط"], ["localization", "اللغة"], ["navigation", "القائمة"], ["homepage", "الرئيسية"], ["social", "التواصل الاجتماعي"], ["contact", "بيانات الاتصال"], ["seo", "SEO"], ["demo", "البيانات التجريبية"]].map(([id, l]) => (
          <a key={id} href={`#${id}`} className="shrink-0 rounded-full border border-line px-3 py-1.5 font-bold hover:border-white/30">{l}</a>
        ))}
      </nav>
      <div className="space-y-6">
        <Panel id="identity" title="هوية النادي">
          <SettingsSection
            settingsKey="identity"
            initial={s.identity}
            fields={[
              { name: "name_ar", label: "اسم النادي (عربي)" },
              { name: "name_en", label: "Club name (English)", dir: "ltr" },
              { name: "short_name", label: "الاختصار (حتى 5 أحرف)", dir: "ltr" },
              { name: "founded_year", label: "سنة التأسيس", type: "number" },
              { name: "slogan_ar", label: "الشعار النصي (عربي)" },
              { name: "slogan_en", label: "Slogan (English)", dir: "ltr" },
              { name: "logo_url", label: "شعار النادي", type: "image", wide: true, help: "يُفضل PNG/WebP بخلفية شفافة. يُستخدم في الموقع والإشعارات وبيانات SEO." },
            ]}
          />
        </Panel>
        <Panel id="theme" title="الألوان والخطوط">
          <SettingsSection
            settingsKey="theme"
            initial={s.theme}
            fields={[
              { name: "primary", label: "اللون الأساسي", type: "color" },
              { name: "accent", label: "اللون الثانوي", type: "color" },
              { name: "font", label: "الخط", type: "select", options: [{ value: "cairo", label: "Cairo" }, { value: "ibm_plex", label: "IBM Plex Sans Arabic" }] },
            ]}
          />
        </Panel>
        <Panel id="localization" title="اللغة">
          <SettingsSection
            settingsKey="localization"
            initial={s.localization}
            fields={[{ name: "default_locale", label: "اللغة الافتراضية للزوار الجدد", type: "select", options: [{ value: "ar", label: "العربية" }, { value: "en", label: "English" }] }]}
          />
        </Panel>
        <Panel id="navigation" title="القائمة الرئيسية">
          <p className="mb-4 text-sm text-muted">رتّب عناصر القائمة وأخفِ ما لا تحتاجه، ويمكنك تغيير اسم العنصر (اترك الحقل فارغًا للاسم الافتراضي).</p>
          <OrderedSettings settingsKey="navigation" listKey="items" initial={s.navigation} labels={NAV_LABELS} editableLabels />
        </Panel>
        <Panel id="homepage" title="أقسام الصفحة الرئيسية">
          <p className="mb-4 text-sm text-muted">رتّب أقسام الصفحة الرئيسية وأظهر أو أخفِ أي قسم. الأقسام التي لا تحتوي بيانات تُخفى تلقائيًا.</p>
          <HomepageOrdered initial={s.homepage} comps={(comps ?? []).map((c) => ({ value: c.id, label: `${c.name_ar} (${c.season?.name ?? ""})` }))} />
        </Panel>
        <Panel id="social" title="حسابات التواصل الاجتماعي">
          <SettingsSection
            settingsKey="social"
            initial={s.social}
            fields={[
              { name: "facebook", label: "Facebook", type: "url" },
              { name: "x", label: "X (Twitter)", type: "url" },
              { name: "instagram", label: "Instagram", type: "url" },
              { name: "youtube", label: "YouTube", type: "url" },
              { name: "tiktok", label: "TikTok", type: "url" },
            ]}
          />
        </Panel>
        <Panel id="contact" title="بيانات الاتصال">
          <SettingsSection
            settingsKey="contact"
            initial={s.contact}
            fields={[
              { name: "email", label: "البريد الإلكتروني", dir: "ltr" },
              { name: "phone", label: "الهاتف", dir: "ltr" },
              { name: "address_ar", label: "العنوان (عربي)" },
              { name: "address_en", label: "Address (English)", dir: "ltr" },
              { name: "map_url", label: "رابط تضمين خرائط Google", type: "url", wide: true, help: "من Google Maps: مشاركة ← تضمين خريطة ← انسخ الرابط الموجود داخل src (يبدأ بـ https://www.google.com/maps/embed)" },
            ]}
          />
        </Panel>
        <Panel id="seo" title="تحسين محركات البحث (SEO)">
          <SettingsSection
            settingsKey="seo"
            initial={s.seo}
            fields={[
              { name: "title_ar", label: "عنوان الموقع (عربي)" },
              { name: "title_en", label: "Site title (English)", dir: "ltr" },
              { name: "description_ar", label: "الوصف (عربي)", type: "textarea" },
              { name: "description_en", label: "Description (English)", type: "textarea", dir: "ltr" },
              { name: "keywords", label: "الكلمات المفتاحية (مفصولة بفاصلة)", wide: true },
              { name: "twitter_handle", label: "حساب X (مثل @club)", dir: "ltr" },
              { name: "og_image_url", label: "صورة المشاركة الافتراضية (1200×630)", type: "image" },
            ]}
          />
        </Panel>
        <Panel id="demo" title="البيانات التجريبية">
          <DemoDataPanel present={demo} />
        </Panel>
      </div>
    </>
  );
}
