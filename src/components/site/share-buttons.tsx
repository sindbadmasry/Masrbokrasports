"use client";

import { useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";

export function ShareButtons({ url, title, labels }: { url: string; title: string; labels: { share: string; copyLink: string; copied: string } }) {
  const [copied, setCopied] = useState(false);
  const enc = encodeURIComponent;
  const links = [
    { name: "WhatsApp", href: `https://wa.me/?text=${enc(`${title} ${url}`)}` },
    { name: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}` },
    { name: "X", href: `https://twitter.com/intent/tweet?url=${enc(url)}&text=${enc(title)}` },
    { name: "Telegram", href: `https://t.me/share/url?url=${enc(url)}&text=${enc(title)}` },
  ];

  async function nativeShare() {
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        /* user cancelled */
      }
    }
  }

  async function copy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="flex items-center gap-1.5 text-sm font-bold text-muted">
        <Share2 size={16} /> {labels.share}
      </span>
      {links.map((l) => (
        <a
          key={l.name}
          href={l.href}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg border border-line px-3 py-1.5 text-xs font-bold hover:border-brand hover:bg-brand"
        >
          {l.name}
        </a>
      ))}
      <button type="button" onClick={copy} className="flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 text-xs font-bold hover:border-brand">
        {copied ? <Check size={14} /> : <Link2 size={14} />} {copied ? labels.copied : labels.copyLink}
      </button>
      <button type="button" onClick={nativeShare} className="rounded-lg border border-line px-3 py-1.5 text-xs font-bold hover:border-brand sm:hidden">
        {labels.share}
      </button>
    </div>
  );
}
