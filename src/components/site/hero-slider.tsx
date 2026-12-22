"use client";
import { STATIC_PREVIEW, withBasePath } from "@/lib/static-preview";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Clock, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

export interface HeroSlide {
  id: string;
  href: string;
  title: string;
  excerpt: string;
  image: string | null;
  imageOptimized: boolean;
  category: string | null;
  categoryColor: string | null;
  date: string;
  breaking: boolean;
}

export function HeroSlider({
  slides,
  dir,
  labels,
}: {
  slides: HeroSlide[];
  dir: "rtl" | "ltr";
  labels: { readMore: string; breaking: string; previous: string; next: string };
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;
  const go = useCallback((i: number) => setIndex(((i % count) + count) % count), [count]);

  useEffect(() => {
    if (paused || count < 2) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), 7000);
    return () => window.clearInterval(id);
  }, [paused, count]);

  if (!count) return null;
  const s = slides[index];
  const PrevIcon = dir === "rtl" ? ChevronRight : ChevronLeft;
  const NextIcon = dir === "rtl" ? ChevronLeft : ChevronRight;

  return (
    <section
      className="relative isolate overflow-hidden bg-black"
      aria-roledescription="carousel"
      aria-label={s.title}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="relative h-[68vh] min-h-[440px] max-h-[760px]">
        <AnimatePresence mode="sync">
          <motion.div
            key={s.id}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            {s.image ? (
              <Image src={withBasePath(s.image)} alt="" fill priority={index === 0} sizes="100vw" unoptimized={STATIC_PREVIEW || !s.imageOptimized} className="object-cover" />
            ) : (
              <div className="absolute inset-0 bg-broadcast" />
            )}
          </motion.div>
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/50 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-l from-transparent via-transparent to-bg/70 rtl:bg-gradient-to-r" />

        <div className="container-site relative flex h-full flex-col justify-end pb-16 sm:pb-20">
          <AnimatePresence mode="wait">
            <motion.div
              key={s.id}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.5 }}
              className="max-w-3xl"
              aria-live="polite"
            >
              <div className="mb-3 flex flex-wrap items-center gap-2">
                {s.breaking && (
                  <span className="flex items-center gap-1 rounded-md bg-live px-2.5 py-1 text-xs font-black">
                    <Zap size={13} /> {labels.breaking}
                  </span>
                )}
                {s.category && (
                  <span className="rounded-md px-2.5 py-1 text-xs font-black text-white" style={{ background: s.categoryColor ?? "var(--brand)" }}>
                    {s.category}
                  </span>
                )}
                <span className="flex items-center gap-1 text-xs text-white/70">
                  <Clock size={13} /> {s.date}
                </span>
              </div>
              <h1 className="text-3xl leading-[1.15] font-black text-balance sm:text-5xl lg:text-6xl">
                <Link href={s.href} className="hover:text-accent focus-visible:text-accent">
                  {s.title}
                </Link>
              </h1>
              {s.excerpt && <p className="mt-4 line-clamp-2 max-w-2xl text-base text-white/80 sm:text-lg">{s.excerpt}</p>}
              <Link
                href={s.href}
                className="mt-6 inline-flex h-12 items-center gap-2 rounded-xl bg-brand px-6 font-bold text-white shadow-[0_10px_30px_-10px_var(--brand)] transition hover:-translate-y-0.5"
              >
                {labels.readMore} <NextIcon size={18} />
              </Link>
            </motion.div>
          </AnimatePresence>
        </div>

        {count > 1 && (
          <div className="absolute inset-x-0 bottom-5">
            <div className="container-site flex items-center gap-3">
              <button type="button" onClick={() => go(index - 1)} aria-label={labels.previous} className="grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-black/40 hover:bg-brand">
                <PrevIcon size={18} />
              </button>
              <div className="flex flex-1 gap-2">
                {slides.map((sl, i) => (
                  <button
                    key={sl.id}
                    type="button"
                    onClick={() => go(i)}
                    aria-label={`${i + 1} / ${count}`}
                    aria-current={i === index}
                    className="group h-1.5 flex-1 overflow-hidden rounded-full bg-white/20"
                  >
                    <span
                      className={cn("block h-full rounded-full bg-white transition-all duration-500", i === index ? "w-full bg-brand" : i < index ? "w-full" : "w-0")}
                    />
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => go(index + 1)} aria-label={labels.next} className="grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-black/40 hover:bg-brand">
                <NextIcon size={18} />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
