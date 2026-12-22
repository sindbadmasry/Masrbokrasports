/**
 * Static preview build (e.g. GitHub Pages). Enabled at build time with NEXT_PUBLIC_STATIC_PREVIEW=1.
 * The site is crawled into plain files, so anything that needs a server (forms, votes, search,
 * query-string filters, view counters, live refresh) is switched off and labelled instead of failing.
 */
export const STATIC_PREVIEW = process.env.NEXT_PUBLIC_STATIC_PREVIEW === "1";

/** Sub-path the site is served from (GitHub Pages: "/<repo>"). Empty for a normal deployment. */
export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");

/** Prefix a root-relative asset path with the base path. Links (next/link) are prefixed by Next itself. */
export function withBasePath(src: string): string {
  if (!BASE_PATH || !src.startsWith("/") || src.startsWith("//") || src === BASE_PATH || src.startsWith(`${BASE_PATH}/`)) return src;
  return `${BASE_PATH}${src}`;
}

/** Page size for list pages: everything on one page in a static build, where ?page= cannot work. */
export function listPageSize(normal: number): number {
  return STATIC_PREVIEW ? 500 : normal;
}
