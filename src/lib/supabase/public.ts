import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { assertSupabaseEnv, publicEnv } from "@/lib/env";

let client: ReturnType<typeof createClient<Database>> | null = null;

/**
 * Cookie-less anonymous client for public pages. Because it never reads cookies,
 * pages that use it can be statically generated and revalidated (ISR).
 * Everything it can read is governed by the anon RLS policies.
 */
export function getPublicClient() {
  assertSupabaseEnv();
  if (!client) {
    client = createClient<Database>(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}
