import type { MetadataRoute } from "next";
import { getSiteSettings } from "@/lib/settings";
import { withBasePath } from "@/lib/static-preview";

export const revalidate = 300;

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { identity, theme } = await getSiteSettings();
  const icon = withBasePath(identity.logo_url || "/brand/crest.svg");
  return {
    name: identity.name_ar,
    short_name: identity.short_name,
    description: identity.slogan_ar || identity.name_en,
    start_url: withBasePath("/"),
    display: "standalone",
    background_color: "#07090f",
    theme_color: theme.primary,
    lang: "ar",
    dir: "rtl",
    icons: [{ src: icon, sizes: "any", type: icon.endsWith(".svg") ? "image/svg+xml" : "image/png" }],
  };
}
