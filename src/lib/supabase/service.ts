import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { assertSupabaseEnv, publicEnv } from "@/lib/env";

/**
 * Service-role client: bypasses RLS. Server-only, used for
 *  - validated & rate-limited public submissions (votes, comments, forms)
 *  - Auth admin API (inviting users).
 * Never import this from a client component.
 */
export function getServiceClient() {
  assertSupabaseEnv();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured");
  return createClient<Database>(publicEnv.supabaseUrl, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
