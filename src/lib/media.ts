import type { Tables } from "@/types/database";
import type { GalleryItem } from "@/components/site/media-gallery";
import { pick, type Locale } from "@/lib/i18n/config";
import { isOptimizable } from "@/lib/images";
import { embedUrlFor, isDirectVideoFile, youtubeId, youtubeThumb } from "@/lib/video";
import { formatDate } from "@/lib/format";

export function toGalleryItem(m: Tables<"media">, locale: Locale): GalleryItem {
  const yt = m.type === "video" ? youtubeId(m.url) : null;
  const thumb = m.thumbnail_url || (yt ? youtubeThumb(yt) : m.type === "image" ? m.url : null);
  return {
    id: m.id,
    type: m.type,
    title: pick(m, "title", locale),
    description: pick(m, "description", locale) || undefined,
    src: m.url,
    thumb,
    optimized: isOptimizable(m.type === "image" ? m.url : thumb),
    embedUrl: m.type === "video" ? embedUrlFor(m.url) : null,
    directVideo: m.type === "video" && isDirectVideoFile(m.url),
    meta: m.taken_at ? formatDate(m.taken_at, locale) : undefined,
  };
}
