import type { Permission } from "@/lib/auth/permissions";
import { FORMATIONS } from "@/lib/domain/formations";

/**
 * Declarative admin resources. One definition drives the list page, the form,
 * the zod validation (client + server) and the server actions.
 * Labels are Arabic (the admin panel language); bilingual content is edited per field.
 */

export type FieldType =
  | "text"
  | "textarea"
  | "richtext"
  | "number"
  | "boolean"
  | "select"
  | "relation"
  | "date"
  | "datetime"
  | "image"
  | "url"
  | "color"
  | "slug"
  | "textlist"
  | "multiselect"
  | "tags";

export interface Option {
  value: string;
  label: string;
}

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: readonly Option[];
  relation?: { table: string; label: string; orderBy?: string; softDelete?: boolean; filter?: Record<string, string | boolean> };
  min?: number;
  max?: number;
  step?: number;
  maxLength?: number;
  help?: string;
  /** Spans the full form width. */
  wide?: boolean;
  /** For slug fields: the field to derive the slug from when left empty. */
  from?: string;
  /** Default value for new records. */
  default?: unknown;
  /** dir attribute for text inputs (e.g. English fields). */
  dir?: "ltr" | "rtl";
  group?: string;
  /** Only used by bi(): whether the English twin is required (defaults to `required`). */
  requiredEn?: boolean;
}

export interface ColumnDef {
  name: string;
  label: string;
  type?: "text" | "boolean" | "date" | "datetime" | "badge" | "image" | "relation";
  /** For relation columns: nested select alias.field */
  path?: string;
  options?: readonly Option[];
}

export interface QuickAction {
  label: string;
  set: Record<string, string | boolean | null>;
  tone?: "success" | "danger" | "neutral";
}

export interface ResourceDef {
  key: string;
  table: string;
  title: string;
  singular: string;
  permission: Permission;
  /** Columns for the list select (besides id) — may include embedded relations. */
  select: string;
  columns: ColumnDef[];
  fields: FieldDef[];
  orderBy: { column: string; ascending: boolean };
  softDelete: boolean;
  searchColumns: string[];
  filters?: { name: string; label: string; options: readonly Option[] }[];
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  quickActions?: QuickAction[];
  /** Fields hidden when creating (e.g. status managed elsewhere). */
  description?: string;
  hasDemoFlag?: boolean;
  /** Primary key column(s); defaults to id. */
  idColumn?: string;
}

const o = (pairs: [string, string][]): Option[] => pairs.map(([value, label]) => ({ value, label }));

/** Bilingual pair of fields: <name>_ar / <name>_en */
function bi(name: string, label: string, type: FieldType = "text", extra: Partial<FieldDef> = {}): FieldDef[] {
  const { requiredEn, ...rest } = extra;
  return [
    { name: `${name}_ar`, label: `${label} (عربي)`, type, dir: "rtl", ...rest },
    { name: `${name}_en`, label: `${label} (English)`, type, dir: "ltr", ...rest, required: requiredEn ?? rest.required },
  ];
}

export const OPTIONS = {
  newsStatus: o([["draft", "مسودة"], ["published", "منشور"], ["archived", "مؤرشف"]]),
  matchStatus: o([
    ["scheduled", "مجدولة"],
    ["live", "مباشر"],
    ["half_time", "استراحة"],
    ["full_time", "انتهت"],
    ["postponed", "مؤجلة"],
    ["cancelled", "ملغاة"],
  ]),
  competitionType: o([["league", "دوري"], ["cup", "كأس"], ["super_cup", "سوبر"], ["friendly", "ودية"], ["continental", "قارية"]]),
  tiebreakers: o([
    ["head_to_head", "المواجهات المباشرة"],
    ["goal_difference", "فارق الأهداف"],
    ["goals_for", "الأهداف المسجلة"],
    ["goals_against", "الأهداف المستقبلة (الأقل)"],
    ["wins", "عدد الانتصارات"],
    ["away_goals", "الأهداف خارج الأرض"],
    ["fair_play", "اللعب النظيف (البطاقات الأقل)"],
  ]),
  position: o([["GK", "حارس مرمى"], ["DF", "مدافع"], ["MF", "وسط"], ["FW", "مهاجم"]]),
  playerStatus: o([["active", "متاح"], ["injured", "مصاب"], ["suspended", "موقوف"], ["unregistered", "غير مقيد"]]),
  foot: o([["right", "اليمنى"], ["left", "اليسرى"], ["both", "كلتاهما"]]),
  staffRole: o([
    ["head_coach", "المدير الفني"],
    ["assistant_coach", "مساعد مدرب"],
    ["goalkeeper_coach", "مدرب حراس"],
    ["fitness_coach", "مدرب لياقة"],
    ["team_manager", "مدير الفريق"],
    ["medical", "الجهاز الطبي"],
    ["media_officer", "المسؤول الإعلامي"],
    ["analyst", "محلل أداء"],
    ["board", "مجلس الإدارة"],
    ["other", "أخرى"],
  ]),
  mediaType: o([["image", "صورة"], ["video", "فيديو"]]),
  mediaProvider: o([["upload", "رفع مباشر / رابط ملف"], ["youtube", "يوتيوب"], ["external", "رابط خارجي (Vimeo…)"]]),
  mediaCategory: o([
    ["match_photos", "صور المباريات"],
    ["training_photos", "صور التدريبات"],
    ["player_photos", "صور اللاعبين"],
    ["competition_photos", "صور البطولات"],
    ["videos", "فيديوهات"],
    ["goals", "الأهداف"],
    ["highlights", "ملخصات المباريات"],
    ["interviews", "المقابلات"],
    ["press_conferences", "المؤتمرات الصحفية"],
    ["history", "أرشيف تاريخي"],
  ]),
  commentStatus: o([["pending", "بانتظار المراجعة"], ["approved", "مقبول"], ["rejected", "مرفوض"], ["spam", "مزعج"]]),
  requestStatus: o([["new", "جديد"], ["in_review", "قيد المراجعة"], ["accepted", "مقبول"], ["rejected", "مرفوض"], ["closed", "مغلق"]]),
  pollType: o([["general", "عام"], ["man_of_the_match", "رجل المباراة"], ["player_of_the_month", "لاعب الشهر"], ["goal_of_the_month", "هدف الشهر"]]),
  sponsorTier: o([["main", "رئيسي"], ["official", "رسمي"], ["partner", "شريك"], ["supplier", "مورد"]]),
  sessionType: o([
    ["tactical", "تكتيكي"],
    ["technical", "مهاري"],
    ["physical", "بدني"],
    ["recovery", "استشفاء"],
    ["testing", "اختبارات"],
    ["match_prep", "تحضير مباراة"],
    ["goalkeeping", "حراسة مرمى"],
  ]),
  programPhase: o([["pre_season", "الإعداد قبل الموسم"], ["in_season", "أثناء الموسم"], ["transition", "المرحلة الانتقالية"], ["rehab", "التأهيل"], ["academy", "الأكاديمية"]]),
  formations: FORMATIONS.map((f) => ({ value: f, label: f })),
  notificationType: o([["general", "عام"], ["match", "مباراة"], ["news", "خبر"]]),
} as const;

const teamRel = { table: "teams", label: "name_ar", softDelete: true } as const;
const seasonRel = { table: "seasons", label: "name", orderBy: "start_date" } as const;
const playerRel = { table: "players", label: "full_name_ar", softDelete: true } as const;
const staffRel = { table: "staff", label: "full_name_ar", softDelete: true } as const;
const matchRel = { table: "matches", label: "slug", orderBy: "kickoff_at", softDelete: true } as const;
const newsRel = { table: "news", label: "title_ar", orderBy: "created_at", softDelete: true } as const;
const sortOrder: FieldDef = { name: "sort_order", label: "ترتيب العرض", type: "number", min: 0, max: 100000, default: 0 };

export const RESOURCES: ResourceDef[] = [
  {
    key: "news",
    table: "news",
    title: "الأخبار",
    singular: "خبر",
    permission: "news.manage",
    select: "id, title_ar, status, published_at, is_breaking, is_featured, views, is_demo, category:news_categories(name_ar)",
    columns: [
      { name: "title_ar", label: "العنوان" },
      { name: "category", label: "التصنيف", type: "relation", path: "category.name_ar" },
      { name: "status", label: "الحالة", type: "badge", options: OPTIONS.newsStatus },
      { name: "published_at", label: "النشر", type: "datetime" },
      { name: "is_breaking", label: "عاجل", type: "boolean" },
      { name: "views", label: "المشاهدات" },
    ],
    fields: [
      ...bi("title", "العنوان", "text", { required: true, requiredEn: false, maxLength: 200 }),
      { name: "slug", label: "الرابط (slug)", type: "slug", from: "title_en", help: "يُنشأ تلقائيًا من العنوان إن تُرك فارغًا" },
      { name: "category_id", label: "التصنيف", type: "relation", relation: { table: "news_categories", label: "name_ar", orderBy: "sort_order" } },
      { name: "tags", label: "الوسوم", type: "tags", wide: true },
      ...bi("excerpt", "المقتطف", "textarea", { maxLength: 500 }),
      { name: "content_ar", label: "المحتوى (عربي)", type: "richtext", wide: true, dir: "rtl" },
      { name: "content_en", label: "Content (English)", type: "richtext", wide: true, dir: "ltr" },
      { name: "cover_url", label: "صورة الغلاف", type: "image" },
      { name: "cover_alt", label: "النص البديل للصورة", type: "text", maxLength: 200 },
      { name: "video_url", label: "رابط فيديو (YouTube/Vimeo)", type: "url", dir: "ltr" },
      { name: "match_id", label: "مباراة مرتبطة", type: "relation", relation: matchRel },
      { name: "author_name", label: "اسم الكاتب", type: "text", maxLength: 120 },
      { name: "status", label: "الحالة", type: "select", options: OPTIONS.newsStatus, required: true, default: "draft" },
      { name: "published_at", label: "تاريخ النشر / الجدولة", type: "datetime", help: "تاريخ مستقبلي = جدولة النشر تلقائيًا" },
      { name: "is_breaking", label: "خبر عاجل", type: "boolean" },
      { name: "is_featured", label: "خبر مميز (السلايدر)", type: "boolean" },
      { name: "allow_comments", label: "السماح بالتعليقات", type: "boolean", default: true },
      { name: "seo_title", label: "عنوان SEO", type: "text", maxLength: 70, group: "seo" },
      { name: "seo_description", label: "وصف SEO", type: "textarea", maxLength: 170, group: "seo" },
    ],
    orderBy: { column: "created_at", ascending: false },
    softDelete: true,
    searchColumns: ["title_ar", "title_en"],
    filters: [{ name: "status", label: "الحالة", options: OPTIONS.newsStatus }],
    hasDemoFlag: true,
  },
  {
    key: "news-categories",
    table: "news_categories",
    title: "تصنيفات الأخبار",
    singular: "تصنيف",
    permission: "news.manage",
    select: "id, name_ar, name_en, slug, color, sort_order, is_demo",
    columns: [
      { name: "name_ar", label: "الاسم" },
      { name: "name_en", label: "English" },
      { name: "slug", label: "الرابط" },
      { name: "sort_order", label: "الترتيب" },
    ],
    fields: [
      ...bi("name", "الاسم", "text", { required: true, maxLength: 60 }),
      { name: "slug", label: "الرابط (slug)", type: "slug", from: "name_en" },
      { name: "color", label: "اللون", type: "color" },
      sortOrder,
    ],
    orderBy: { column: "sort_order", ascending: true },
    softDelete: false,
    searchColumns: ["name_ar", "name_en"],
    hasDemoFlag: true,
  },
  {
    key: "news-tags",
    table: "news_tags",
    title: "الوسوم",
    singular: "وسم",
    permission: "news.manage",
    select: "id, name_ar, name_en, slug, is_demo",
    columns: [
      { name: "name_ar", label: "الاسم" },
      { name: "name_en", label: "English" },
      { name: "slug", label: "الرابط" },
    ],
    fields: [...bi("name", "الاسم", "text", { required: true, maxLength: 60 }), { name: "slug", label: "الرابط (slug)", type: "slug", from: "name_en" }],
    orderBy: { column: "name_ar", ascending: true },
    softDelete: false,
    searchColumns: ["name_ar", "name_en"],
    hasDemoFlag: true,
  },
  {
    key: "comments",
    table: "comments",
    title: "التعليقات",
    singular: "تعليق",
    permission: "comments.moderate",
    select: "id, author_name, body, status, created_at, news:news(title_ar)",
    columns: [
      { name: "author_name", label: "الاسم" },
      { name: "body", label: "التعليق" },
      { name: "news", label: "الخبر", type: "relation", path: "news.title_ar" },
      { name: "status", label: "الحالة", type: "badge", options: OPTIONS.commentStatus },
      { name: "created_at", label: "التاريخ", type: "datetime" },
    ],
    fields: [
      { name: "author_name", label: "الاسم", type: "text", required: true, maxLength: 60 },
      { name: "body", label: "التعليق", type: "textarea", required: true, maxLength: 1000, wide: true },
      { name: "status", label: "الحالة", type: "select", options: OPTIONS.commentStatus, required: true },
    ],
    orderBy: { column: "created_at", ascending: false },
    softDelete: false,
    searchColumns: ["author_name", "body"],
    filters: [{ name: "status", label: "الحالة", options: OPTIONS.commentStatus }],
    canCreate: false,
    quickActions: [
      { label: "قبول", set: { status: "approved" }, tone: "success" },
      { label: "رفض", set: { status: "rejected" }, tone: "danger" },
      { label: "مزعج", set: { status: "spam" }, tone: "neutral" },
    ],
  },
  {
    key: "matches",
    table: "matches",
    title: "المباريات",
    singular: "مباراة",
    permission: "matches.manage",
    select:
      "id, slug, kickoff_at, status, home_score, away_score, round, is_demo, home:teams!matches_home_team_id_fkey(name_ar), away:teams!matches_away_team_id_fkey(name_ar), competition:competitions(name_ar)",
    columns: [
      { name: "kickoff_at", label: "الموعد", type: "datetime" },
      { name: "home", label: "المضيف", type: "relation", path: "home.name_ar" },
      { name: "score", label: "النتيجة" },
      { name: "away", label: "الضيف", type: "relation", path: "away.name_ar" },
      { name: "competition", label: "البطولة", type: "relation", path: "competition.name_ar" },
      { name: "status", label: "الحالة", type: "badge", options: OPTIONS.matchStatus },
    ],
    fields: [
      { name: "competition_id", label: "البطولة", type: "relation", relation: { table: "competitions", label: "name_ar", softDelete: true }, required: true },
      { name: "round", label: "الجولة / الدور", type: "text", maxLength: 60 },
      { name: "home_team_id", label: "الفريق المضيف", type: "relation", relation: teamRel, required: true },
      { name: "away_team_id", label: "الفريق الضيف", type: "relation", relation: teamRel, required: true },
      { name: "kickoff_at", label: "موعد الانطلاق", type: "datetime", required: true },
      { name: "slug", label: "الرابط (slug)", type: "slug", help: "يُنشأ تلقائيًا إن تُرك فارغًا" },
      { name: "venue", label: "الملعب", type: "text", maxLength: 120 },
      { name: "referee", label: "الحكم", type: "text", maxLength: 120 },
      { name: "attendance", label: "الحضور", type: "number", min: 0, max: 200000 },
      { name: "status", label: "الحالة", type: "select", options: OPTIONS.matchStatus, required: true, default: "scheduled" },
      { name: "live_minute", label: "الدقيقة الحالية", type: "number", min: 0, max: 150 },
      { name: "home_score", label: "أهداف المضيف", type: "number", min: 0, max: 99 },
      { name: "away_score", label: "أهداف الضيف", type: "number", min: 0, max: 99 },
      { name: "home_penalties", label: "ركلات ترجيح المضيف", type: "number", min: 0, max: 99 },
      { name: "away_penalties", label: "ركلات ترجيح الضيف", type: "number", min: 0, max: 99 },
      { name: "home_formation", label: "خطة المضيف", type: "select", options: OPTIONS.formations },
      { name: "away_formation", label: "خطة الضيف", type: "select", options: OPTIONS.formations },
      { name: "home_coach", label: "مدرب المضيف", type: "text", maxLength: 120 },
      { name: "away_coach", label: "مدرب الضيف", type: "text", maxLength: 120 },
      { name: "highlights_url", label: "رابط الملخص (YouTube/Vimeo)", type: "url", dir: "ltr" },
      {
        name: "stream_url",
        label: "رابط البث الرسمي",
        type: "url",
        dir: "ltr",
        help: "يُعرض فقط إذا كان من مزود بث رسمي (YouTube/Vimeo). لا يوجد بث وهمي.",
      },
      { name: "report_ar", label: "تقرير المباراة (عربي)", type: "richtext", wide: true, dir: "rtl" },
      { name: "report_en", label: "Match report (English)", type: "richtext", wide: true, dir: "ltr" },
    ],
    orderBy: { column: "kickoff_at", ascending: false },
    softDelete: true,
    searchColumns: ["slug", "round", "venue"],
    filters: [{ name: "status", label: "الحالة", options: OPTIONS.matchStatus }],
    hasDemoFlag: true,
  },
  {
    key: "competitions",
    table: "competitions",
    title: "البطولات",
    singular: "بطولة",
    permission: "competitions.manage",
    select: "id, name_ar, type, slug, is_demo, season:seasons(name)",
    columns: [
      { name: "name_ar", label: "الاسم" },
      { name: "season", label: "الموسم", type: "relation", path: "season.name" },
      { name: "type", label: "النوع", type: "badge", options: OPTIONS.competitionType },
      { name: "slug", label: "الرابط" },
    ],
    fields: [
      ...bi("name", "الاسم", "text", { required: true, maxLength: 120 }),
      { name: "slug", label: "الرابط (slug)", type: "slug", from: "name_en" },
      { name: "season_id", label: "الموسم", type: "relation", relation: seasonRel, required: true },
      { name: "type", label: "النوع", type: "select", options: OPTIONS.competitionType, required: true, default: "league" },
      { name: "logo_url", label: "الشعار", type: "image" },
      { name: "rounds_count", label: "عدد الجولات", type: "number", min: 1, max: 100 },
      { name: "points_win", label: "نقاط الفوز", type: "number", min: 0, max: 10, required: true, default: 3 },
      { name: "points_draw", label: "نقاط التعادل", type: "number", min: 0, max: 10, required: true, default: 1 },
      { name: "points_loss", label: "نقاط الخسارة", type: "number", min: 0, max: 10, required: true, default: 0 },
      {
        name: "tiebreakers",
        label: "معايير كسر التعادل (بالترتيب)",
        type: "multiselect",
        options: OPTIONS.tiebreakers,
        wide: true,
        default: ["goal_difference", "goals_for", "head_to_head"],
        help: "تُطبق بالترتيب الذي تختاره عند تساوي النقاط",
      },
      { name: "show_standings", label: "عرض جدول الترتيب", type: "boolean", default: true },
      ...bi("description", "الوصف", "textarea", { maxLength: 2000 }),
    ],
    orderBy: { column: "created_at", ascending: false },
    softDelete: true,
    searchColumns: ["name_ar", "name_en", "slug"],
    hasDemoFlag: true,
  },
  {
    key: "seasons",
    table: "seasons",
    title: "المواسم",
    singular: "موسم",
    permission: "competitions.manage",
    select: "id, name, start_date, end_date, is_current, is_demo",
    columns: [
      { name: "name", label: "الموسم" },
      { name: "start_date", label: "البداية", type: "date" },
      { name: "end_date", label: "النهاية", type: "date" },
      { name: "is_current", label: "الحالي", type: "boolean" },
    ],
    fields: [
      { name: "name", label: "اسم الموسم", type: "text", required: true, maxLength: 20, help: "مثال: 2026-2027" },
      { name: "start_date", label: "تاريخ البداية", type: "date", required: true },
      { name: "end_date", label: "تاريخ النهاية", type: "date", required: true },
      { name: "is_current", label: "الموسم الحالي", type: "boolean", help: "سيُلغى تعيين أي موسم حالي آخر تلقائيًا" },
    ],
    orderBy: { column: "start_date", ascending: false },
    softDelete: false,
    searchColumns: ["name"],
    hasDemoFlag: true,
  },
  {
    key: "teams",
    table: "teams",
    title: "الفرق",
    singular: "فريق",
    permission: "competitions.manage",
    select: "id, name_ar, name_en, short_name, logo_url, city, is_own_club, is_demo",
    columns: [
      { name: "logo_url", label: "", type: "image" },
      { name: "name_ar", label: "الاسم" },
      { name: "short_name", label: "الاختصار" },
      { name: "city", label: "المدينة" },
      { name: "is_own_club", label: "فريقنا", type: "boolean" },
    ],
    fields: [
      ...bi("name", "الاسم", "text", { required: true, maxLength: 120 }),
      { name: "short_name", label: "الاختصار (حتى 5 أحرف)", type: "text", maxLength: 5, dir: "ltr" },
      { name: "logo_url", label: "الشعار", type: "image" },
      { name: "city", label: "المدينة", type: "text", maxLength: 80 },
      { name: "stadium", label: "الملعب", type: "text", maxLength: 120 },
      { name: "founded_year", label: "سنة التأسيس", type: "number", min: 1850, max: 2100 },
    ],
    orderBy: { column: "name_ar", ascending: true },
    softDelete: true,
    searchColumns: ["name_ar", "name_en", "short_name"],
    description: "بيانات فريقنا (الاسم والشعار) تُدار من الإعدادات وتتزامن تلقائيًا.",
    hasDemoFlag: true,
  },
  {
    key: "players",
    table: "players",
    title: "اللاعبون",
    singular: "لاعب",
    permission: "players.manage",
    select: "id, full_name_ar, shirt_number, position, status, photo_url, is_featured, is_demo",
    columns: [
      { name: "photo_url", label: "", type: "image" },
      { name: "shirt_number", label: "#" },
      { name: "full_name_ar", label: "الاسم" },
      { name: "position", label: "المركز", type: "badge", options: OPTIONS.position },
      { name: "status", label: "الحالة", type: "badge", options: OPTIONS.playerStatus },
      { name: "is_featured", label: "مميز", type: "boolean" },
    ],
    fields: [
      ...bi("full_name", "الاسم الكامل", "text", { required: true, maxLength: 120 }),
      ...bi("short_name", "اسم القميص", "text", { maxLength: 40 }),
      { name: "slug", label: "الرابط (slug)", type: "slug", from: "full_name_en" },
      { name: "photo_url", label: "الصورة", type: "image" },
      { name: "shirt_number", label: "رقم القميص", type: "number", min: 1, max: 99 },
      { name: "position", label: "المركز", type: "select", options: OPTIONS.position, required: true },
      { name: "detailed_position", label: "المركز التفصيلي (مثل CB, RW)", type: "text", maxLength: 10, dir: "ltr" },
      { name: "status", label: "الحالة", type: "select", options: OPTIONS.playerStatus, required: true, default: "active" },
      { name: "birth_date", label: "تاريخ الميلاد", type: "date" },
      { name: "nationality", label: "الجنسية", type: "text", maxLength: 60 },
      { name: "height_cm", label: "الطول (سم)", type: "number", min: 120, max: 230 },
      { name: "weight_kg", label: "الوزن (كجم)", type: "number", min: 35, max: 150 },
      { name: "preferred_foot", label: "القدم المفضلة", type: "select", options: OPTIONS.foot },
      { name: "joined_at", label: "تاريخ الانضمام", type: "date" },
      { name: "is_featured", label: "لاعب مميز (الرئيسية)", type: "boolean" },
      sortOrder,
      ...bi("bio", "النبذة", "textarea", { maxLength: 4000, wide: true }),
    ],
    orderBy: { column: "shirt_number", ascending: true },
    softDelete: true,
    searchColumns: ["full_name_ar", "full_name_en"],
    filters: [{ name: "position", label: "المركز", options: OPTIONS.position }],
    hasDemoFlag: true,
  },
  {
    key: "player-tests",
    table: "player_tests",
    title: "اختبارات اللاعبين",
    singular: "اختبار",
    permission: "players.manage",
    select: "id, test_date, test_type, value, unit, player:players(full_name_ar)",
    columns: [
      { name: "player", label: "اللاعب", type: "relation", path: "player.full_name_ar" },
      { name: "test_type", label: "الاختبار" },
      { name: "value", label: "القيمة" },
      { name: "unit", label: "الوحدة" },
      { name: "test_date", label: "التاريخ", type: "date" },
    ],
    fields: [
      { name: "player_id", label: "اللاعب", type: "relation", relation: playerRel, required: true },
      { name: "test_type", label: "نوع الاختبار", type: "text", required: true, maxLength: 80, help: "مثل: سرعة 30م، القفز العمودي، Yo-Yo" },
      { name: "value", label: "القيمة", type: "number", required: true, step: 0.01, min: -100000, max: 100000 },
      { name: "unit", label: "الوحدة", type: "text", maxLength: 20 },
      { name: "test_date", label: "التاريخ", type: "date", required: true },
      { name: "notes", label: "ملاحظات", type: "textarea", maxLength: 1000, wide: true },
    ],
    orderBy: { column: "test_date", ascending: false },
    softDelete: false,
    searchColumns: ["test_type"],
  },
  {
    key: "staff",
    table: "staff",
    title: "الجهاز الفني والإداري",
    singular: "عضو",
    permission: "staff.manage",
    select: "id, full_name_ar, role, photo_url, sort_order, is_demo",
    columns: [
      { name: "photo_url", label: "", type: "image" },
      { name: "full_name_ar", label: "الاسم" },
      { name: "role", label: "الدور", type: "badge", options: OPTIONS.staffRole },
      { name: "sort_order", label: "الترتيب" },
    ],
    fields: [
      ...bi("full_name", "الاسم الكامل", "text", { required: true, maxLength: 120 }),
      { name: "slug", label: "الرابط (slug)", type: "slug", from: "full_name_en" },
      { name: "role", label: "الدور", type: "select", options: OPTIONS.staffRole, required: true },
      ...bi("title", "المسمى الوظيفي", "text", { maxLength: 120 }),
      { name: "photo_url", label: "الصورة", type: "image" },
      { name: "nationality", label: "الجنسية", type: "text", maxLength: 60 },
      { name: "birth_date", label: "تاريخ الميلاد", type: "date" },
      { name: "joined_at", label: "تاريخ الانضمام", type: "date" },
      sortOrder,
      ...bi("bio", "النبذة", "textarea", { maxLength: 4000, wide: true }),
    ],
    orderBy: { column: "sort_order", ascending: true },
    softDelete: true,
    searchColumns: ["full_name_ar", "full_name_en"],
    hasDemoFlag: true,
  },
  {
    key: "media",
    table: "media",
    title: "المركز الإعلامي",
    singular: "مادة إعلامية",
    permission: "media.manage",
    select: "id, title_ar, type, category, provider, thumbnail_url, url, is_featured, is_demo, created_at",
    columns: [
      { name: "thumbnail_url", label: "", type: "image" },
      { name: "title_ar", label: "العنوان" },
      { name: "type", label: "النوع", type: "badge", options: OPTIONS.mediaType },
      { name: "category", label: "التصنيف", type: "badge", options: OPTIONS.mediaCategory },
      { name: "is_featured", label: "مميز", type: "boolean" },
    ],
    fields: [
      ...bi("title", "العنوان", "text", { required: true, requiredEn: false, maxLength: 200 }),
      { name: "type", label: "النوع", type: "select", options: OPTIONS.mediaType, required: true, default: "image" },
      { name: "provider", label: "المصدر", type: "select", options: OPTIONS.mediaProvider, required: true, default: "upload" },
      { name: "category", label: "التصنيف", type: "select", options: OPTIONS.mediaCategory, required: true },
      { name: "url", label: "الملف / الرابط", type: "image", required: true, help: "ارفع صورة أو فيديو، أو ألصق رابط YouTube/Vimeo" },
      { name: "thumbnail_url", label: "الصورة المصغرة", type: "image", help: "اختياري — تُستخدم صورة YouTube تلقائيًا" },
      { name: "season_id", label: "الموسم", type: "relation", relation: seasonRel },
      { name: "match_id", label: "المباراة", type: "relation", relation: matchRel },
      { name: "player_id", label: "اللاعب", type: "relation", relation: playerRel },
      { name: "taken_at", label: "التاريخ", type: "date" },
      { name: "is_featured", label: "مميز", type: "boolean" },
      ...bi("description", "الوصف", "textarea", { maxLength: 1000 }),
    ],
    orderBy: { column: "created_at", ascending: false },
    softDelete: true,
    searchColumns: ["title_ar", "title_en"],
    filters: [
      { name: "type", label: "النوع", options: OPTIONS.mediaType },
      { name: "category", label: "التصنيف", options: OPTIONS.mediaCategory },
    ],
    hasDemoFlag: true,
  },
  {
    key: "sponsors",
    table: "sponsors",
    title: "الرعاة",
    singular: "راعٍ",
    permission: "sponsors.manage",
    select: "id, name, logo_url, tier, is_active, sort_order, is_demo",
    columns: [
      { name: "logo_url", label: "", type: "image" },
      { name: "name", label: "الاسم" },
      { name: "tier", label: "الفئة", type: "badge", options: OPTIONS.sponsorTier },
      { name: "is_active", label: "نشط", type: "boolean" },
    ],
    fields: [
      { name: "name", label: "الاسم", type: "text", required: true, maxLength: 120 },
      { name: "logo_url", label: "الشعار", type: "image" },
      { name: "website_url", label: "الموقع الإلكتروني", type: "url", dir: "ltr" },
      { name: "tier", label: "الفئة", type: "select", options: OPTIONS.sponsorTier, required: true, default: "partner" },
      { name: "is_active", label: "نشط", type: "boolean", default: true },
      sortOrder,
    ],
    orderBy: { column: "sort_order", ascending: true },
    softDelete: true,
    searchColumns: ["name"],
    hasDemoFlag: true,
  },
  {
    key: "pages",
    table: "pages",
    title: "الصفحات الثابتة",
    singular: "صفحة",
    permission: "pages.manage",
    select: "id, title_ar, slug, is_published, show_in_footer, sort_order",
    columns: [
      { name: "title_ar", label: "العنوان" },
      { name: "slug", label: "الرابط" },
      { name: "is_published", label: "منشورة", type: "boolean" },
      { name: "show_in_footer", label: "في التذييل", type: "boolean" },
    ],
    fields: [
      ...bi("title", "العنوان", "text", { required: true, maxLength: 160 }),
      { name: "slug", label: "الرابط (slug)", type: "slug", from: "title_en" },
      { name: "content_ar", label: "المحتوى (عربي)", type: "richtext", wide: true, dir: "rtl" },
      { name: "content_en", label: "Content (English)", type: "richtext", wide: true, dir: "ltr" },
      { name: "is_published", label: "منشورة", type: "boolean", default: true },
      { name: "show_in_footer", label: "إظهار في التذييل", type: "boolean" },
      sortOrder,
    ],
    orderBy: { column: "sort_order", ascending: true },
    softDelete: true,
    searchColumns: ["title_ar", "title_en", "slug"],
  },
  {
    key: "history",
    table: "history_milestones",
    title: "محطات التاريخ",
    singular: "محطة",
    permission: "history.manage",
    select: "id, year, title_ar, sort_order, is_demo",
    columns: [
      { name: "year", label: "السنة" },
      { name: "title_ar", label: "العنوان" },
    ],
    fields: [
      { name: "year", label: "السنة", type: "number", required: true, min: 1850, max: 2100 },
      ...bi("title", "العنوان", "text", { required: true, maxLength: 160 }),
      ...bi("description", "الوصف", "textarea", { maxLength: 2000 }),
      { name: "image_url", label: "صورة", type: "image" },
      sortOrder,
    ],
    orderBy: { column: "year", ascending: true },
    softDelete: true,
    searchColumns: ["title_ar", "title_en"],
    hasDemoFlag: true,
  },
  {
    key: "trophies",
    table: "trophies",
    title: "البطولات والألقاب",
    singular: "لقب",
    permission: "history.manage",
    select: "id, title_ar, seasons, image_url, sort_order, is_demo",
    columns: [
      { name: "image_url", label: "", type: "image" },
      { name: "title_ar", label: "اللقب" },
      { name: "seasons", label: "المواسم" },
    ],
    fields: [
      ...bi("title", "اسم اللقب", "text", { required: true, maxLength: 160 }),
      { name: "seasons", label: "مواسم التتويج", type: "textlist", wide: true, help: "افصل بين المواسم بفاصلة: 2018-2019, 2022-2023" },
      { name: "image_url", label: "صورة الكأس", type: "image" },
      ...bi("description", "الوصف", "textarea", { maxLength: 2000 }),
      sortOrder,
    ],
    orderBy: { column: "sort_order", ascending: true },
    softDelete: true,
    searchColumns: ["title_ar", "title_en"],
    hasDemoFlag: true,
  },
  {
    key: "legends",
    table: "legends",
    title: "الشخصيات التاريخية",
    singular: "شخصية",
    permission: "history.manage",
    select: "id, name_ar, era, photo_url, sort_order, is_demo",
    columns: [
      { name: "photo_url", label: "", type: "image" },
      { name: "name_ar", label: "الاسم" },
      { name: "era", label: "الحقبة" },
    ],
    fields: [
      ...bi("name", "الاسم", "text", { required: true, maxLength: 120 }),
      ...bi("role", "الدور", "text", { maxLength: 120 }),
      { name: "era", label: "الحقبة", type: "text", maxLength: 40, dir: "ltr" },
      { name: "photo_url", label: "الصورة", type: "image" },
      ...bi("bio", "النبذة", "textarea", { maxLength: 2000 }),
      sortOrder,
    ],
    orderBy: { column: "sort_order", ascending: true },
    softDelete: true,
    searchColumns: ["name_ar", "name_en"],
    hasDemoFlag: true,
  },
  {
    key: "academy-groups",
    table: "academy_groups",
    title: "الفئات العمرية",
    singular: "فئة",
    permission: "academy.manage",
    select: "id, name_ar, birth_year_from, birth_year_to, accepting_applications, sort_order, is_demo",
    columns: [
      { name: "name_ar", label: "الفئة" },
      { name: "birth_year_from", label: "مواليد من" },
      { name: "birth_year_to", label: "إلى" },
      { name: "accepting_applications", label: "يقبل طلبات", type: "boolean" },
    ],
    fields: [
      ...bi("name", "الاسم", "text", { required: true, maxLength: 80 }),
      { name: "slug", label: "الرابط (slug)", type: "slug", from: "name_en" },
      { name: "birth_year_from", label: "مواليد من", type: "number", min: 1990, max: 2100 },
      { name: "birth_year_to", label: "مواليد إلى", type: "number", min: 1990, max: 2100 },
      { name: "coach_staff_id", label: "المدرب", type: "relation", relation: staffRel },
      ...bi("schedule", "مواعيد التدريب", "text", { maxLength: 200 }),
      ...bi("description", "الوصف", "textarea", { maxLength: 2000 }),
      { name: "accepting_applications", label: "يقبل طلبات الانضمام", type: "boolean", default: true },
      sortOrder,
    ],
    orderBy: { column: "sort_order", ascending: true },
    softDelete: true,
    searchColumns: ["name_ar", "name_en"],
    hasDemoFlag: true,
  },
  {
    key: "training-sessions",
    table: "training_sessions",
    title: "جدول التدريبات",
    singular: "حصة تدريبية",
    permission: "academy.manage",
    select: "id, title_ar, session_type, starts_at, is_public, is_demo, group:academy_groups(name_ar)",
    columns: [
      { name: "starts_at", label: "الموعد", type: "datetime" },
      { name: "title_ar", label: "العنوان" },
      { name: "session_type", label: "النوع", type: "badge", options: OPTIONS.sessionType },
      { name: "group", label: "الفئة", type: "relation", path: "group.name_ar" },
      { name: "is_public", label: "عام", type: "boolean" },
    ],
    fields: [
      ...bi("title", "العنوان", "text", { required: true, maxLength: 160 }),
      { name: "session_type", label: "النوع", type: "select", options: OPTIONS.sessionType, required: true },
      { name: "academy_group_id", label: "الفئة (فارغ = الفريق الأول)", type: "relation", relation: { table: "academy_groups", label: "name_ar", softDelete: true } },
      { name: "program_id", label: "البرنامج", type: "relation", relation: { table: "training_programs", label: "title_ar", softDelete: true } },
      { name: "starts_at", label: "البداية", type: "datetime", required: true },
      { name: "ends_at", label: "النهاية", type: "datetime", required: true },
      { name: "location", label: "المكان", type: "text", maxLength: 120 },
      ...bi("notes", "ملاحظات", "textarea", { maxLength: 1000 }),
      { name: "is_public", label: "إظهار في الموقع", type: "boolean", default: true },
    ],
    orderBy: { column: "starts_at", ascending: false },
    softDelete: true,
    searchColumns: ["title_ar", "title_en", "location"],
    hasDemoFlag: true,
  },
  {
    key: "training-programs",
    table: "training_programs",
    title: "البرامج التدريبية",
    singular: "برنامج",
    permission: "academy.manage",
    select: "id, title_ar, phase, starts_on, ends_on, is_demo",
    columns: [
      { name: "title_ar", label: "البرنامج" },
      { name: "phase", label: "المرحلة", type: "badge", options: OPTIONS.programPhase },
      { name: "starts_on", label: "من", type: "date" },
      { name: "ends_on", label: "إلى", type: "date" },
    ],
    fields: [
      ...bi("title", "العنوان", "text", { required: true, maxLength: 160 }),
      { name: "phase", label: "المرحلة", type: "select", options: OPTIONS.programPhase, required: true },
      { name: "starts_on", label: "من", type: "date" },
      { name: "ends_on", label: "إلى", type: "date" },
      ...bi("description", "الوصف", "textarea", { maxLength: 2000 }),
      sortOrder,
    ],
    orderBy: { column: "sort_order", ascending: true },
    softDelete: true,
    searchColumns: ["title_ar", "title_en"],
    hasDemoFlag: true,
  },
  {
    key: "applications",
    table: "academy_applications",
    title: "طلبات الانضمام للأكاديمية",
    singular: "طلب",
    permission: "academy.manage",
    select: "id, player_name, birth_date, guardian_name, phone, status, created_at, group:academy_groups(name_ar)",
    columns: [
      { name: "player_name", label: "اللاعب" },
      { name: "birth_date", label: "الميلاد", type: "date" },
      { name: "group", label: "الفئة", type: "relation", path: "group.name_ar" },
      { name: "phone", label: "الهاتف" },
      { name: "status", label: "الحالة", type: "badge", options: OPTIONS.requestStatus },
      { name: "created_at", label: "التاريخ", type: "datetime" },
    ],
    fields: [
      { name: "player_name", label: "اسم اللاعب", type: "text", required: true, maxLength: 120 },
      { name: "birth_date", label: "تاريخ الميلاد", type: "date", required: true },
      { name: "guardian_name", label: "ولي الأمر", type: "text", required: true, maxLength: 120 },
      { name: "phone", label: "الهاتف", type: "text", required: true, maxLength: 30, dir: "ltr" },
      { name: "email", label: "البريد", type: "text", maxLength: 200, dir: "ltr" },
      { name: "academy_group_id", label: "الفئة", type: "relation", relation: { table: "academy_groups", label: "name_ar", softDelete: true } },
      { name: "preferred_position", label: "المركز المفضل", type: "text", maxLength: 60 },
      { name: "current_club", label: "النادي الحالي", type: "text", maxLength: 120 },
      { name: "notes", label: "ملاحظات", type: "textarea", maxLength: 2000, wide: true },
      { name: "status", label: "الحالة", type: "select", options: OPTIONS.requestStatus, required: true },
    ],
    orderBy: { column: "created_at", ascending: false },
    softDelete: false,
    searchColumns: ["player_name", "guardian_name", "phone"],
    filters: [{ name: "status", label: "الحالة", options: OPTIONS.requestStatus }],
    canCreate: false,
    quickActions: [
      { label: "قيد المراجعة", set: { status: "in_review" }, tone: "neutral" },
      { label: "قبول", set: { status: "accepted" }, tone: "success" },
      { label: "رفض", set: { status: "rejected" }, tone: "danger" },
    ],
  },
  {
    key: "polls",
    table: "polls",
    title: "التصويتات والاستطلاعات",
    singular: "تصويت",
    permission: "polls.manage",
    select: "id, question_ar, type, is_active, opens_at, closes_at, is_demo",
    columns: [
      { name: "question_ar", label: "السؤال" },
      { name: "type", label: "النوع", type: "badge", options: OPTIONS.pollType },
      { name: "is_active", label: "نشط", type: "boolean" },
      { name: "closes_at", label: "يغلق", type: "datetime" },
    ],
    fields: [
      ...bi("question", "السؤال", "text", { required: true, requiredEn: false, maxLength: 200 }),
      { name: "type", label: "النوع", type: "select", options: OPTIONS.pollType, required: true, default: "general" },
      { name: "match_id", label: "المباراة (لرجل المباراة)", type: "relation", relation: matchRel },
      { name: "opens_at", label: "يفتح في", type: "datetime" },
      { name: "closes_at", label: "يغلق في", type: "datetime" },
      { name: "is_active", label: "نشط", type: "boolean", default: true },
      { name: "show_results", label: "إظهار النتائج بعد التصويت", type: "boolean", default: true },
    ],
    orderBy: { column: "created_at", ascending: false },
    softDelete: true,
    searchColumns: ["question_ar", "question_en"],
    description: "بعد الحفظ أضف الخيارات من صفحة التعديل.",
    hasDemoFlag: true,
  },
  {
    key: "notifications",
    table: "notifications",
    title: "الإشعارات",
    singular: "إشعار",
    permission: "notifications.manage",
    select: "id, title_ar, type, published_at, link, is_demo",
    columns: [
      { name: "title_ar", label: "العنوان" },
      { name: "type", label: "النوع", type: "badge", options: OPTIONS.notificationType },
      { name: "published_at", label: "النشر", type: "datetime" },
    ],
    fields: [
      ...bi("title", "العنوان", "text", { required: true, requiredEn: false, maxLength: 160 }),
      ...bi("body", "النص", "textarea", { maxLength: 500 }),
      { name: "type", label: "النوع", type: "select", options: OPTIONS.notificationType, required: true, default: "general" },
      { name: "link", label: "الرابط (مسار داخلي مثل /news/...)", type: "text", maxLength: 300, dir: "ltr" },
      { name: "news_id", label: "خبر مرتبط", type: "relation", relation: newsRel },
      { name: "match_id", label: "مباراة مرتبطة", type: "relation", relation: matchRel },
      { name: "published_at", label: "وقت النشر", type: "datetime" },
    ],
    orderBy: { column: "published_at", ascending: false },
    softDelete: false,
    searchColumns: ["title_ar", "title_en"],
    description: "تُنشأ إشعارات تلقائية عند بدء/انتهاء المباريات ونشر الأخبار العاجلة.",
    hasDemoFlag: true,
  },
  {
    key: "messages",
    table: "contact_messages",
    title: "رسائل التواصل",
    singular: "رسالة",
    permission: "messages.manage",
    select: "id, name, email, subject, status, created_at",
    columns: [
      { name: "name", label: "الاسم" },
      { name: "email", label: "البريد" },
      { name: "subject", label: "الموضوع" },
      { name: "status", label: "الحالة", type: "badge", options: OPTIONS.requestStatus },
      { name: "created_at", label: "التاريخ", type: "datetime" },
    ],
    fields: [
      { name: "name", label: "الاسم", type: "text", required: true, maxLength: 120 },
      { name: "email", label: "البريد", type: "text", required: true, maxLength: 200, dir: "ltr" },
      { name: "phone", label: "الهاتف", type: "text", maxLength: 30, dir: "ltr" },
      { name: "subject", label: "الموضوع", type: "text", required: true, maxLength: 200 },
      { name: "message", label: "الرسالة", type: "textarea", required: true, maxLength: 5000, wide: true },
      { name: "status", label: "الحالة", type: "select", options: OPTIONS.requestStatus, required: true },
    ],
    orderBy: { column: "created_at", ascending: false },
    softDelete: false,
    searchColumns: ["name", "email", "subject"],
    filters: [{ name: "status", label: "الحالة", options: OPTIONS.requestStatus }],
    canCreate: false,
    quickActions: [
      { label: "قيد المراجعة", set: { status: "in_review" }, tone: "neutral" },
      { label: "إغلاق", set: { status: "closed" }, tone: "success" },
    ],
  },
  {
    key: "subscribers",
    table: "subscribers",
    title: "المشتركون في النشرة",
    singular: "مشترك",
    permission: "messages.manage",
    select: "id, email, locale, created_at, unsubscribed_at",
    columns: [
      { name: "email", label: "البريد" },
      { name: "locale", label: "اللغة" },
      { name: "created_at", label: "تاريخ الاشتراك", type: "datetime" },
      { name: "unsubscribed_at", label: "ألغى الاشتراك", type: "datetime" },
    ],
    fields: [],
    orderBy: { column: "created_at", ascending: false },
    softDelete: false,
    searchColumns: ["email"],
    canCreate: false,
    canEdit: false,
    description: "يمكن تصدير القائمة بصيغة CSV لاستخدامها مع مزود البريد.",
  },
];

export function getResource(key: string): ResourceDef | undefined {
  return RESOURCES.find((r) => r.key === key);
}
