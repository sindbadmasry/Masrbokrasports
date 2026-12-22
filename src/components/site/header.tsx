"use client";

import { STATIC_PREVIEW, withBasePath } from "@/lib/static-preview";
import { useLocalStorage } from "@/lib/hooks/use-local-storage";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Menu, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { SocialLinks, type SocialMap } from "./social-links";

const noopSubscribe = () => () => {};

export interface NavItem {
  key: string;
  href: string;
  label: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  link: string | null;
  date: string;
}

export function SiteHeader({
  locale,
  siteName,
  logoUrl,
  nav,
  labels,
  social,
  notifications,
}: {
  locale: string;
  siteName: string;
  logoUrl: string;
  nav: NavItem[];
  labels: { search: string; menu: string; close: string; notifications: string; switchTo: string; switchShort: string; noData: string };
  social: SocialMap;
  notifications: NotificationItem[];
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [seenAt, setSeenAt] = useLocalStorage("notifications_seen_at");
  // Portal target only exists on the client; the header's backdrop-filter would otherwise clip a fixed drawer.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    // close menus on navigation (state adjustment during render, no effect needed)
    setPrevPath(pathname);
    setOpen(false);
    setBellOpen(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  const otherLocale = locale === "ar" ? "en" : "ar";
  const switchHref = pathname.replace(/^\/(ar|en)(?=\/|$)/, `/${otherLocale}`) || `/${otherLocale}`;
  const unread = notifications.filter((n) => !seenAt || n.date > seenAt).length;

  const isActive = (href: string) => {
    const base = `/${locale}`;
    if (href === base) return pathname === base;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  function toggleBell() {
    setBellOpen((v) => !v);
    const now = new Date().toISOString();
    setSeenAt(now);
  }

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b transition-colors duration-300",
        scrolled ? "border-line bg-bg/90 backdrop-blur-xl" : "border-transparent bg-bg/60 backdrop-blur",
      )}
    >
      <div className="h-1 w-full bg-gradient-to-l from-brand via-accent to-brand" aria-hidden />
      <div className="container-site flex h-16 items-center gap-4 lg:h-20">
        <Link href={`/${locale}`} className="flex shrink-0 items-center gap-3" aria-label={siteName}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={withBasePath(logoUrl)} alt="" width={44} height={44} className="h-10 w-10 object-contain lg:h-12 lg:w-12" />
          <span className="hidden max-w-44 text-base leading-tight font-black sm:block xl:max-w-36 xl:text-sm 2xl:max-w-48 2xl:text-lg">{siteName}</span>
        </Link>

        <nav aria-label="Main" className="hidden flex-1 items-center justify-center xl:flex">
          <ul className="flex items-center gap-0.5">
            {nav.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={cn(
                    "relative rounded-lg px-2.5 py-2 text-sm font-bold whitespace-nowrap text-fg/80 transition hover:text-fg 2xl:px-3 2xl:text-[0.95rem]",
                    isActive(item.href) && "text-fg after:absolute after:inset-x-3 after:-bottom-[1.05rem] after:h-[3px] after:rounded-full after:bg-brand",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ms-auto flex items-center gap-1 xl:ms-0">
          {!STATIC_PREVIEW && (
            <Link href={`/${locale}/search`} className="grid h-10 w-10 place-items-center rounded-xl hover:bg-white/8" aria-label={labels.search}>
              <Search size={20} />
            </Link>
          )}
          <div className="relative">
            <button
              type="button"
              onClick={toggleBell}
              className="relative grid h-10 w-10 place-items-center rounded-xl hover:bg-white/8"
              aria-label={labels.notifications}
              aria-expanded={bellOpen}
            >
              <Bell size={20} />
              {unread > 0 && (
                <span className="absolute top-1.5 end-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] font-black">
                  {unread}
                </span>
              )}
            </button>
            <AnimatePresence>
              {bellOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="absolute end-0 top-12 w-80 overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
                >
                  <p className="border-b border-line px-4 py-3 text-sm font-black">{labels.notifications}</p>
                  <ul className="max-h-96 overflow-y-auto">
                    {notifications.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted">{labels.noData}</li>}
                    {notifications.map((n) => (
                      <li key={n.id} className="border-b border-line/60 last:border-0">
                        {n.link ? (
                          <Link href={`/${locale}${n.link}`} className="block px-4 py-3 text-sm hover:bg-white/5">
                            {n.title}
                          </Link>
                        ) : (
                          <p className="px-4 py-3 text-sm">{n.title}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <Link
            href={switchHref}
            hrefLang={otherLocale}
            className="grid h-10 min-w-10 place-items-center rounded-xl border border-line px-2 text-sm font-black hover:border-brand"
            aria-label={labels.switchTo}
            title={labels.switchTo}
          >
            {labels.switchShort}
          </Link>
          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-xl hover:bg-white/8 xl:hidden"
            onClick={() => setOpen(true)}
            aria-label={labels.menu}
            aria-expanded={open}
            aria-controls="mobile-nav"
          >
            <Menu size={22} />
          </button>
        </div>
      </div>

      {mounted && createPortal(
      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-nav"
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[60] xl:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
            <motion.nav
              initial={{ x: locale === "ar" ? "100%" : "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: locale === "ar" ? "100%" : "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 260 }}
              className="absolute inset-y-0 start-0 flex w-[82%] max-w-sm flex-col bg-surface p-5"
            >
              <div className="mb-6 flex items-center justify-between">
                <span className="font-black">{siteName}</span>
                <button type="button" onClick={() => setOpen(false)} className="grid h-10 w-10 place-items-center rounded-xl hover:bg-white/8" aria-label={labels.close}>
                  <X size={22} />
                </button>
              </div>
              <ul className="flex-1 space-y-1 overflow-y-auto">
                {nav.map((item, i) => (
                  <motion.li key={item.key} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.03 * i }}>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center rounded-xl px-4 py-3 text-lg font-bold",
                        isActive(item.href) ? "bg-brand text-white" : "hover:bg-white/5",
                      )}
                    >
                      {item.label}
                    </Link>
                  </motion.li>
                ))}
              </ul>
              <div className="border-t border-line pt-4">
                <SocialLinks social={social} />
              </div>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>,
      document.body,
      )}
    </header>
  );
}
