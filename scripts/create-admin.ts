/**
 * Bootstrap (or promote) an admin account.
 *
 *   npm run admin:create -- --email admin@club.com --password 'S3cure-pass' [--role super_admin] [--name "Full Name"]
 *
 * Uses SUPABASE_SERVICE_ROLE_KEY from .env.local / the environment. Run it on a trusted machine only.
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

config({ path: ".env.local" });
config();

const ROLES = ["super_admin", "club_manager", "news_editor", "match_manager", "team_manager", "media_manager"];

function arg(name: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

async function main() {
  const email = arg("email")?.trim().toLowerCase();
  const password = arg("password");
  const role = arg("role") ?? "super_admin";
  const fullName = arg("name") ?? null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required");
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("--email is required");
  if (!ROLES.includes(role)) throw new Error(`--role must be one of: ${ROLES.join(", ")}`);

  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  // Find existing user by email (paginate through auth users).
  let userId: string | null = null;
  for (let page = 1; page < 50 && !userId; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    userId = data.users.find((u) => u.email?.toLowerCase() === email)?.id ?? null;
    if (data.users.length < 200) break;
  }

  if (!userId) {
    if (!password || password.length < 10) throw new Error("--password (min 10 chars) is required for a new account");
    const { data, error } = await supabase.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: fullName } });
    if (error) throw error;
    userId = data.user.id;
    console.log(`Created auth user ${email}`);
  } else if (password) {
    if (password.length < 10) throw new Error("--password must be at least 10 characters");
    const { error } = await supabase.auth.admin.updateUserById(userId, { password });
    if (error) throw error;
    console.log(`Updated password for ${email}`);
  }

  const { error } = await supabase
    .from("profiles")
    .upsert({ id: userId, email, role_key: role, is_active: true, ...(fullName ? { full_name: fullName } : {}) }, { onConflict: "id" });
  if (error) throw error;
  console.log(`✔ ${email} is now an active "${role}".`);
}

main().catch((e) => {
  console.error("✖", e instanceof Error ? e.message : e);
  process.exit(1);
});
