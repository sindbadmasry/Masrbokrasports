"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Activity, BarChart3, Bell, CalendarDays, ClipboardList, Clock, ExternalLink, FileText, Folder, Handshake, History, Image as ImageIcon,
  Inbox, Lock, LogOut, Mail, Menu, MessageSquare, Newspaper, ScrollText, Settings, Shield, Star, Swords, Tag, Trophy, UserCog, Users,
  UsersRound, Vote, X,
} from "lucide-react";
import type { AdminNavGroup } from "@/lib/admin/nav";
import { logoutAction } from "@/app/admin/actions/auth";
import { cn } from "@/lib/utils";

const ICONS = {
  dashboard: BarChart3, news: Newspaper, folder: Folder, tag: Tag, comments: MessageSquare, media: ImageIcon, page: FileText,
  matches: Swords, trophy: Trophy, calendar: CalendarDays, shield: Shield, players: UsersRound, activity: Activity, staff: UserCog,
  groups: Users, clock: Clock, clipboard: ClipboardList, inbox: Inbox, history: History, star: Star, vote: Vote, bell: Bell,
  handshake: Handshake, mail: Mail, users: Users, settings: Settings, lock: Lock, audit: ScrollText,
} as const;

export function AdminSidebar({
  groups,
  siteName,
  user,
  badges,
}: {
  groups: AdminNavGroup[];
  siteName: string;
  user: { email: string; role: string };
  badges: Record<string, number>;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [prev, setPrev] = useState(pathname);
  if (prev !== pathname) {
    setPrev(pathname);
    setOpen(false);
  }
  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`));

  const nav = (
    <nav aria-label="لوحة التحكم" className="flex-1 space-y-5 overflow-y-auto px-3 pb-6">
      {groups.map((g) => (
        <div key={g.label}>
          <p className="px-3 pb-1.5 text-[11px] font-bold tracking-wide text-muted">{g.label}</p>
          <ul className="space-y-0.5">
            {g.items.map((item) => {
              const Icon = ICONS[item.icon as keyof typeof ICONS] ?? FileText;
              const badge = badges[item.href];
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active(item.href) ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-bold transition",
                      active(item.href) ? "bg-brand text-white" : "text-fg/80 hover:bg-white/5 hover:text-fg",
                    )}
                  >
                    <Icon size={17} aria-hidden />
                    <span className="flex-1">{item.label}</span>
                    {badge ? <span className="rounded-full bg-accent px-2 text-[11px] font-black text-black">{badge}</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const footer = (
    <div className="border-t border-line p-4 text-sm">
      <p className="truncate font-bold" dir="ltr">{user.email}</p>
      <p className="text-xs text-muted">{user.role}</p>
      <div className="mt-3 flex gap-2">
        <Link href="/" target="_blank" className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-line px-2 py-1.5 text-xs font-bold hover:border-white/30">
          <ExternalLink size={14} /> الموقع
        </Link>
        <form action={logoutAction} className="flex-1">
          <button type="submit" className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-line px-2 py-1.5 text-xs font-bold hover:border-brand hover:text-brand">
            <LogOut size={14} /> خروج
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <>
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-surface/95 px-4 py-3 backdrop-blur lg:hidden">
        <span className="font-black">{siteName}</span>
        <button type="button" onClick={() => setOpen(true)} aria-label="القائمة" aria-expanded={open} className="grid h-10 w-10 place-items-center rounded-xl hover:bg-white/8">
          <Menu size={22} />
        </button>
      </div>
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-e border-line bg-surface lg:flex">
        <Link href="/admin" className="block px-6 py-5 text-lg font-black">{siteName}</Link>
        {nav}
        {footer}
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 start-0 flex w-72 flex-col bg-surface">
            <div className="flex items-center justify-between px-5 py-4">
              <span className="font-black">{siteName}</span>
              <button type="button" onClick={() => setOpen(false)} aria-label="إغلاق" className="grid h-9 w-9 place-items-center rounded-lg hover:bg-white/8">
                <X size={20} />
              </button>
            </div>
            {nav}
            {footer}
          </aside>
        </div>
      )}
    </>
  );
}
