import type { Permission } from "@/lib/auth/permissions";

export interface AdminNavItem {
  href: string;
  label: string;
  icon: string;
  permission: Permission;
}

export interface AdminNavGroup {
  label: string;
  items: AdminNavItem[];
}

/** Sidebar structure; each item is shown only when the user holds its permission. */
export const ADMIN_NAV: AdminNavGroup[] = [
  { label: "عام", items: [{ href: "/admin", label: "لوحة المعلومات", icon: "dashboard", permission: "dashboard.view" }] },
  {
    label: "المحتوى",
    items: [
      { href: "/admin/news", label: "الأخبار", icon: "news", permission: "news.manage" },
      { href: "/admin/news-categories", label: "التصنيفات", icon: "folder", permission: "news.manage" },
      { href: "/admin/news-tags", label: "الوسوم", icon: "tag", permission: "news.manage" },
      { href: "/admin/comments", label: "التعليقات", icon: "comments", permission: "comments.moderate" },
      { href: "/admin/media", label: "المركز الإعلامي", icon: "media", permission: "media.manage" },
      { href: "/admin/pages", label: "الصفحات", icon: "page", permission: "pages.manage" },
    ],
  },
  {
    label: "الرياضة",
    items: [
      { href: "/admin/matches", label: "المباريات", icon: "matches", permission: "matches.manage" },
      { href: "/admin/competitions", label: "البطولات", icon: "trophy", permission: "competitions.manage" },
      { href: "/admin/seasons", label: "المواسم", icon: "calendar", permission: "competitions.manage" },
      { href: "/admin/teams", label: "الفرق", icon: "shield", permission: "competitions.manage" },
      { href: "/admin/players", label: "اللاعبون", icon: "players", permission: "players.manage" },
      { href: "/admin/player-tests", label: "اختبارات اللاعبين", icon: "activity", permission: "players.manage" },
      { href: "/admin/staff", label: "الجهاز الفني", icon: "staff", permission: "staff.manage" },
    ],
  },
  {
    label: "الأكاديمية",
    items: [
      { href: "/admin/academy-groups", label: "الفئات العمرية", icon: "groups", permission: "academy.manage" },
      { href: "/admin/training-sessions", label: "جدول التدريبات", icon: "clock", permission: "academy.manage" },
      { href: "/admin/training-programs", label: "البرامج التدريبية", icon: "clipboard", permission: "academy.manage" },
      { href: "/admin/applications", label: "طلبات الانضمام", icon: "inbox", permission: "academy.manage" },
    ],
  },
  {
    label: "التاريخ والجماهير",
    items: [
      { href: "/admin/history", label: "محطات التاريخ", icon: "history", permission: "history.manage" },
      { href: "/admin/trophies", label: "الألقاب", icon: "trophy", permission: "history.manage" },
      { href: "/admin/legends", label: "الأساطير", icon: "star", permission: "history.manage" },
      { href: "/admin/polls", label: "التصويتات", icon: "vote", permission: "polls.manage" },
      { href: "/admin/notifications", label: "الإشعارات", icon: "bell", permission: "notifications.manage" },
      { href: "/admin/sponsors", label: "الرعاة", icon: "handshake", permission: "sponsors.manage" },
    ],
  },
  {
    label: "التواصل",
    items: [
      { href: "/admin/messages", label: "رسائل التواصل", icon: "mail", permission: "messages.manage" },
      { href: "/admin/subscribers", label: "المشتركون", icon: "users", permission: "messages.manage" },
    ],
  },
  {
    label: "النظام",
    items: [
      { href: "/admin/settings", label: "الإعدادات", icon: "settings", permission: "settings.manage" },
      { href: "/admin/users", label: "المستخدمون والصلاحيات", icon: "lock", permission: "users.manage" },
      { href: "/admin/audit", label: "سجل العمليات", icon: "audit", permission: "audit.view" },
    ],
  },
];
