import "server-only";
import { cache } from "react";
import { getPublicClient } from "@/lib/supabase/public";
import type { Tables } from "@/types/database";

export const NEWS_CARD_SELECT =
  "id, slug, title_ar, title_en, excerpt_ar, excerpt_en, cover_url, cover_alt, published_at, is_breaking, is_featured, views, video_url, category:news_categories(id, slug, name_ar, name_en, color)" as const;

export type NewsCategoryLite = Pick<Tables<"news_categories">, "id" | "slug" | "name_ar" | "name_en" | "color">;
export type NewsCard = Pick<
  Tables<"news">,
  "id" | "slug" | "title_ar" | "title_en" | "excerpt_ar" | "excerpt_en" | "cover_url" | "cover_alt" | "published_at" | "is_breaking" | "is_featured" | "views" | "video_url"
> & { category: NewsCategoryLite | null };

/** Visible news = published and not scheduled in the future (also enforced by RLS). */
function visible() {
  return getPublicClient()
    .from("news")
    .select(NEWS_CARD_SELECT, { count: "exact" })
    .eq("status", "published")
    .is("deleted_at", null)
    .lte("published_at", new Date().toISOString());
}

export async function getLatestNews(limit = 8, offset = 0): Promise<NewsCard[]> {
  const { data } = await visible().order("published_at", { ascending: false }).range(offset, offset + limit - 1);
  return (data ?? []) as NewsCard[];
}

export async function getHeroNews(limit = 5): Promise<NewsCard[]> {
  const { data } = await visible()
    .order("is_featured", { ascending: false })
    .order("published_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as NewsCard[];
}

export async function getBreakingNews(): Promise<NewsCard[]> {
  const since = new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString();
  const { data } = await visible().eq("is_breaking", true).gte("published_at", since).order("published_at", { ascending: false }).limit(5);
  return (data ?? []) as NewsCard[];
}

export interface NewsQuery {
  page?: number;
  pageSize?: number;
  category?: string;
  tag?: string;
  q?: string;
  month?: string; // YYYY-MM
}

export async function searchNews(query: NewsQuery) {
  const supabase = getPublicClient();
  const pageSize = query.pageSize ?? 12;
  const page = Math.max(1, query.page ?? 1);
  let q = visible();

  if (query.category) {
    const { data: cat } = await supabase.from("news_categories").select("id").eq("slug", query.category).maybeSingle();
    if (!cat) return { items: [] as NewsCard[], total: 0, page, pageSize };
    q = q.eq("category_id", cat.id);
  }
  if (query.tag) {
    const { data: tag } = await supabase.from("news_tags").select("id").eq("slug", query.tag).maybeSingle();
    if (!tag) return { items: [] as NewsCard[], total: 0, page, pageSize };
    const { data: links } = await supabase.from("news_tag_map").select("news_id").eq("tag_id", tag.id);
    q = q.in("id", (links ?? []).map((l) => l.news_id));
  }
  if (query.month && /^\d{4}-\d{2}$/.test(query.month)) {
    const [y, m] = query.month.split("-").map(Number);
    const start = new Date(Date.UTC(y, m - 1, 1));
    const end = new Date(Date.UTC(y, m, 1));
    q = q.gte("published_at", start.toISOString()).lt("published_at", end.toISOString());
  }
  if (query.q && query.q.trim().length >= 2) {
    const term = query.q.trim().replace(/[%_,()]/g, " ").slice(0, 80);
    q = q.or(`title_ar.ilike.%${term}%,title_en.ilike.%${term}%,excerpt_ar.ilike.%${term}%,excerpt_en.ilike.%${term}%`);
  }

  const from = (page - 1) * pageSize;
  const { data, count, error } = await q.order("published_at", { ascending: false }).range(from, from + pageSize - 1);
  if (error) throw new Error(error.message);
  return { items: (data ?? []) as NewsCard[], total: count ?? 0, page, pageSize };
}

export const getNewsBySlug = cache(async (slug: string) => {
  const { data } = await getPublicClient()
    .from("news")
    .select("*, category:news_categories(id, slug, name_ar, name_en, color), tags:news_tag_map(tag:news_tags(id, slug, name_ar, name_en))")
    .eq("slug", slug)
    .eq("status", "published")
    .is("deleted_at", null)
    .lte("published_at", new Date().toISOString())
    .maybeSingle();
  return data;
});

export async function getRelatedNews(newsId: string, categoryId: string | null, limit = 3): Promise<NewsCard[]> {
  let q = visible().neq("id", newsId);
  if (categoryId) q = q.eq("category_id", categoryId);
  const { data } = await q.order("published_at", { ascending: false }).limit(limit);
  const items = (data ?? []) as NewsCard[];
  if (items.length < limit) {
    const more = await getLatestNews(limit + 1);
    for (const n of more) if (n.id !== newsId && !items.find((i) => i.id === n.id) && items.length < limit) items.push(n);
  }
  return items;
}

export const getNewsCategories = cache(async () => {
  const { data } = await getPublicClient().from("news_categories").select("*").order("sort_order");
  return data ?? [];
});

export const getNewsTags = cache(async () => {
  const { data } = await getPublicClient().from("news_tags").select("*").order("name_ar");
  return data ?? [];
});

/** Distinct YYYY-MM months that contain published news (archive). */
export const getNewsArchiveMonths = cache(async () => {
  const { data } = await getPublicClient()
    .from("news")
    .select("published_at")
    .eq("status", "published")
    .is("deleted_at", null)
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false })
    .limit(1000);
  const months = new Map<string, number>();
  for (const n of data ?? []) {
    if (!n.published_at) continue;
    const key = n.published_at.slice(0, 7);
    months.set(key, (months.get(key) ?? 0) + 1);
  }
  return [...months].map(([month, count]) => ({ month, count }));
});

export async function getApprovedComments(newsId: string) {
  const { data } = await getPublicClient()
    .from("comments")
    .select("id, author_name, body, created_at")
    .eq("news_id", newsId)
    .eq("status", "approved")
    .order("created_at", { ascending: true })
    .limit(200);
  return data ?? [];
}
