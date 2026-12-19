import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const LOCALES = ["ar", "en"];
const LOCALE_COOKIE = "NEXT_LOCALE";

let cachedDefault: { value: string; at: number } | null = null;

/** Default language from Admin → Settings (cached 60 s per instance), env fallback. */
async function defaultLocale(): Promise<string> {
  const fallback = process.env.NEXT_PUBLIC_DEFAULT_LOCALE === "en" ? "en" : "ar";
  if (cachedDefault && Date.now() - cachedDefault.at < 60_000) return cachedDefault.value;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return fallback;
  try {
    const res = await fetch(`${url}/rest/v1/site_settings?key=eq.localization&select=value`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(1500),
    });
    const rows = (await res.json()) as { value?: { default_locale?: string } }[];
    const value = rows?.[0]?.value?.default_locale;
    cachedDefault = { value: value && LOCALES.includes(value) ? value : fallback, at: Date.now() };
    return cachedDefault.value;
  } catch {
    return fallback;
  }
}

async function refreshAdminSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isLogin = request.nextUrl.pathname.startsWith("/admin/login");
  if (!user && !isLogin) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return refreshAdminSession(request);
  }

  const first = pathname.split("/")[1];
  if (LOCALES.includes(first)) {
    const response = NextResponse.next();
    if (request.cookies.get(LOCALE_COOKIE)?.value !== first) {
      response.cookies.set(LOCALE_COOKIE, first, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
    }
    return response;
  }

  // Unprefixed public path → redirect to the preferred locale.
  const cookieLocale = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = cookieLocale && LOCALES.includes(cookieLocale) ? cookieLocale : await defaultLocale();
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    // Everything except Next internals, API routes, metadata files and static assets.
    "/((?!_next/|api/|auth/|favicon.ico|icon|apple-icon|robots.txt|sitemap.xml|feed.xml|manifest.webmanifest|brand/|demo/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|txt|xml)$).*)",
  ],
};
