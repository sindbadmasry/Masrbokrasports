"use client";
import { STATIC_PREVIEW, withBasePath } from "@/lib/static-preview";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, ExternalLink, Play, X } from "lucide-react";

export interface GalleryItem {
  id: string;
  type: "image" | "video";
  title: string;
  description?: string;
  src: string;
  thumb: string | null;
  optimized: boolean;
  embedUrl: string | null;
  directVideo: boolean;
  meta?: string;
}

export function MediaGallery({
  items,
  dir,
  labels,
}: {
  items: GalleryItem[];
  dir: "rtl" | "ltr";
  labels: { close: string; previous: string; next: string; play: string; openOriginal: string };
}) {
  const [open, setOpen] = useState<number | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const move = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + items.length) % items.length)), [items.length]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") move(dir === "rtl" ? -1 : 1);
      if (e.key === "ArrowLeft") move(dir === "rtl" ? 1 : -1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, close, move, dir]);

  const current = open !== null ? items[open] : null;
  const PrevIcon = dir === "rtl" ? ChevronRight : ChevronLeft;
  const NextIcon = dir === "rtl" ? ChevronLeft : ChevronRight;

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((item, i) => (
          <li key={item.id} className={i % 7 === 0 ? "sm:col-span-2 sm:row-span-2" : ""}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              className="group relative block aspect-square w-full overflow-hidden rounded-2xl border border-line bg-surface-2 text-start"
            >
              {item.thumb ? (
                <Image src={withBasePath(item.thumb)} alt={item.title} fill sizes="(min-width: 1024px) 25vw, 50vw" unoptimized={STATIC_PREVIEW || !item.optimized} className="object-cover transition duration-500 group-hover:scale-105" />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-brand/40 to-surface-3" />
              )}
              <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
              {item.type === "video" && (
                <span className="absolute inset-0 grid place-items-center">
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-brand/90 shadow-lg transition group-hover:scale-110">
                    <Play size={24} className="ms-1" fill="currentColor" />
                    <span className="sr-only">{labels.play}</span>
                  </span>
                </span>
              )}
              <span className="absolute inset-x-0 bottom-0 p-3">
                <span className="line-clamp-2 text-sm font-bold">{item.title}</span>
                {item.meta && <span className="mt-0.5 block text-[11px] text-white/60">{item.meta}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <AnimatePresence>
        {current && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={current.title}
            className="fixed inset-0 z-[80] flex flex-col bg-black/95"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="flex items-center justify-between gap-3 p-4">
              <p className="line-clamp-1 font-bold">{current.title}</p>
              <div className="flex items-center gap-2">
                {!current.embedUrl && (
                  <a href={current.src} target="_blank" rel="noopener noreferrer" className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10" aria-label={labels.openOriginal}>
                    <ExternalLink size={18} />
                  </a>
                )}
                <button type="button" onClick={close} className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10" aria-label={labels.close} autoFocus>
                  <X size={22} />
                </button>
              </div>
            </div>
            <div className="relative flex flex-1 items-center justify-center px-4 pb-6" onClick={(e) => e.target === e.currentTarget && close()}>
              {current.type === "image" ? (
                <div className="relative h-full w-full max-w-6xl">
                  <Image src={withBasePath(current.src)} alt={current.title} fill sizes="100vw" unoptimized={STATIC_PREVIEW || !current.optimized} className="object-contain" />
                </div>
              ) : current.embedUrl ? (
                <iframe
                  src={current.embedUrl}
                  title={current.title}
                  className="aspect-video w-full max-w-5xl rounded-xl"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : current.directVideo ? (
                <video src={withBasePath(current.src)} controls autoPlay className="max-h-full w-full max-w-5xl rounded-xl" />
              ) : (
                <a href={current.src} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-brand px-6 py-3 font-bold">
                  {labels.openOriginal}
                </a>
              )}
              {items.length > 1 && (
                <>
                  <button type="button" onClick={() => move(-1)} className="absolute start-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 hover:bg-brand" aria-label={labels.previous}>
                    <PrevIcon />
                  </button>
                  <button type="button" onClick={() => move(1)} className="absolute end-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 hover:bg-brand" aria-label={labels.next}>
                    <NextIcon />
                  </button>
                </>
              )}
            </div>
            {current.description && <p className="mx-auto max-w-3xl px-4 pb-6 text-center text-sm text-white/70">{current.description}</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
