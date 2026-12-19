/** Public (browser-safe) environment values. Server secrets live in `env.server.ts`. */
export const publicEnv = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  defaultLocale: (process.env.NEXT_PUBLIC_DEFAULT_LOCALE === "en" ? "en" : "ar") as "ar" | "en",
  timezone: process.env.NEXT_PUBLIC_TIMEZONE ?? "Africa/Cairo",
};

export function assertSupabaseEnv() {
  if (!publicEnv.supabaseUrl || !publicEnv.supabaseAnonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY. Copy .env.example to .env.local (see docs/DEPLOYMENT.md).",
    );
  }
}
