import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

/**
 * Local runs only: clear rate-limit counters so repeated runs of the form tests are not throttled,
 * Never touches a remote project.
 */
export default async function globalSetup() {
  config({ path: ".env.local" });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key || !/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(url)) return;
  const db = createClient(url, key, { auth: { persistSession: false } });
  await db.from("rate_limits").delete().neq("key", "");
}
