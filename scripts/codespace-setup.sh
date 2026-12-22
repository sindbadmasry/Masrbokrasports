#!/usr/bin/env bash
# Prepares a GitHub Codespace (or any dev container): starts the local Supabase stack,
# writes .env.local from it and creates a first super admin. Safe to run more than once.
set -euo pipefail
cd "$(dirname "$0")/.."
export SUPABASE_TELEMETRY_DISABLED=1 DO_NOT_TRACK=1

echo "▶ Starting local Supabase (first run downloads images, ~3-5 min)…"
for i in 1 2 3; do
  if npx supabase start -x realtime,imgproxy,mailpit,studio,edge-runtime,logflare,vector,supavisor,postgres-meta; then break; fi
  echo "  retrying in 10s…"; sleep 10
done

status_json="$(npx supabase status -o json 2>/dev/null)"
get() { node -e "const s=JSON.parse(process.argv[1]);process.stdout.write(s[process.argv[2]]||'')" "$status_json" "$1"; }

site_url="http://localhost:3000"
if [ -n "${CODESPACE_NAME:-}" ] && [ -n "${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-}" ]; then
  site_url="https://${CODESPACE_NAME}-3000.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}"
fi

if [ ! -f .env.local ]; then
  cat > .env.local <<ENV
NEXT_PUBLIC_SUPABASE_URL=$(get API_URL)
NEXT_PUBLIC_SUPABASE_ANON_KEY=$(get ANON_KEY)
SUPABASE_SERVICE_ROLE_KEY=$(get SERVICE_ROLE_KEY)
NEXT_PUBLIC_SITE_URL=${site_url}
NEXT_PUBLIC_DEFAULT_LOCALE=ar
NEXT_PUBLIC_TIMEZONE=Africa/Cairo
FINGERPRINT_SECRET=$(node -e "process.stdout.write(require('crypto').randomBytes(32).toString('hex'))")
ENV
  echo "✔ Wrote .env.local"
fi

# CI (static preview build) only needs the data, not an admin account.
if [ -n "${CI:-}" ]; then exit 0; fi

if [ ! -f .codespace-admin.txt ]; then
  password="Admin-$(node -e "process.stdout.write(require('crypto').randomBytes(6).toString('hex'))")-1"
  npm run -s admin:create -- --email admin@example.com --password "$password" --role super_admin --name "Admin"
  printf 'Admin panel: %s/admin\nEmail:    admin@example.com\nPassword: %s\n' "$site_url" "$password" > .codespace-admin.txt
fi

echo
echo "════════════════════════════════════════════"
cat .codespace-admin.txt
echo "════════════════════════════════════════════"
