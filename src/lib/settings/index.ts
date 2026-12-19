import "server-only";
import { cache } from "react";
import { getPublicClient } from "@/lib/supabase/public";
import { parseSettings, type SiteSettings } from "./schema";

export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  const { data, error } = await getPublicClient().from("site_settings").select("key, value");
  if (error) {
    console.error("[settings] failed to load site settings", error.message);
    return parseSettings([]);
  }
  return parseSettings(data ?? []);
});

export const isDemoDataPresent = cache(async (): Promise<boolean> => {
  const { data } = await getPublicClient().rpc("demo_data_present");
  return Boolean(data);
});

export * from "./schema";
