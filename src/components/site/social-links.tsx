import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type SocialMap = { facebook: string; x: string; instagram: string; youtube: string; tiktok: string };

function Svg({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden>
      {children}
    </svg>
  );
}

const ICONS: Record<keyof SocialMap, { label: string; icon: ReactNode }> = {
  facebook: {
    label: "Facebook",
    icon: <Svg><path d="M14 8.5V6.6c0-.8.5-1.1.9-1.1H17V2h-3c-3.3 0-4 2.4-4 4v2.5H8V12h2v10h4V12h2.7l.4-3.5H14z" /></Svg>,
  },
  x: {
    label: "X",
    icon: <Svg><path d="M17.8 3h3.1l-6.8 7.8L22 21h-6.2l-4.9-6.3L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z" /></Svg>,
  },
  instagram: {
    label: "Instagram",
    icon: <Svg><path d="M12 7.3A4.7 4.7 0 1 0 12 16.7 4.7 4.7 0 0 0 12 7.3zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0zM12 2c-2.7 0-3 0-4.1.1C4.3 2.3 2.3 4.3 2.1 7.9 2 9 2 9.3 2 12s0 3 .1 4.1c.2 3.6 2.2 5.6 5.8 5.8 1.1.1 1.4.1 4.1.1s3 0 4.1-.1c3.6-.2 5.6-2.2 5.8-5.8.1-1.1.1-1.4.1-4.1s0-3-.1-4.1c-.2-3.6-2.2-5.6-5.8-5.8C15 2 14.7 2 12 2zm0 1.8c2.7 0 3 0 4 .1 2.7.1 3.9 1.4 4 4 .1 1 .1 1.3.1 4s0 3-.1 4c-.1 2.6-1.3 3.9-4 4-1 .1-1.3.1-4 .1s-3 0-4-.1c-2.7-.1-3.9-1.4-4-4-.1-1-.1-1.3-.1-4s0-3 .1-4c.1-2.6 1.3-3.9 4-4 1-.1 1.3-.1 4-.1z" /></Svg>,
  },
  youtube: {
    label: "YouTube",
    icon: <Svg><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.8 15V9l5.8 3-5.8 3z" /></Svg>,
  },
  tiktok: {
    label: "TikTok",
    icon: <Svg><path d="M16.6 2h-3.4v13.4a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9.1a6.3 6.3 0 1 0 5.4 6.3V8.7a8 8 0 0 0 4.4 1.3V6.6a4.5 4.5 0 0 1-4.4-4.6z" /></Svg>,
  },
};

export function SocialLinks({ social, className }: { social: SocialMap; className?: string }) {
  const entries = (Object.keys(ICONS) as (keyof SocialMap)[]).filter((k) => social[k]);
  if (!entries.length) return null;
  return (
    <ul className={cn("flex flex-wrap items-center gap-2", className)}>
      {entries.map((k) => (
        <li key={k}>
          <a
            href={social[k]}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={ICONS[k].label}
            className="grid h-10 w-10 place-items-center rounded-xl border border-line text-fg/80 transition hover:border-brand hover:bg-brand hover:text-white"
          >
            {ICONS[k].icon}
          </a>
        </li>
      ))}
    </ul>
  );
}
