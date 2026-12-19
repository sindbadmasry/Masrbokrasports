/** Video URL helpers: YouTube detection and safe embed URLs. */

export function youtubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtu.be") return clean(u.pathname.slice(1));
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (u.pathname === "/watch") return clean(u.searchParams.get("v"));
      const m = u.pathname.match(/^\/(embed|shorts|live|v)\/([^/?#]+)/);
      if (m) return clean(m[2]);
    }
  } catch {
    return null;
  }
  return null;
}

function clean(id: string | null) {
  return id && /^[A-Za-z0-9_-]{6,20}$/.test(id) ? id : null;
}

export function youtubeEmbedUrl(id: string) {
  return `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
}

export function youtubeThumb(id: string) {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

export function vimeoId(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = url.match(/^https?:\/\/(?:www\.)?(?:player\.)?vimeo\.com\/(?:video\/)?(\d{5,12})/);
  return m ? m[1] : null;
}

/** Returns an iframe-safe embed URL for supported providers, or null. */
export function embedUrlFor(url: string | null | undefined): string | null {
  const yt = youtubeId(url);
  if (yt) return youtubeEmbedUrl(yt);
  const vm = vimeoId(url);
  if (vm) return `https://player.vimeo.com/video/${vm}`;
  return null;
}

export function isDirectVideoFile(url: string | null | undefined) {
  return !!url && /\.(mp4|webm)(\?.*)?$/i.test(url);
}
