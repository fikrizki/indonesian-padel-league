#!/usr/bin/env bash
# Asks the live database, as a guest, whether it answers and still hides private data.
# Changes nothing. Uses only the public values from src/data/dbConfig.ts.
set -euo pipefail
cd "$(dirname "$0")/.."

config="${DB_CONFIG:-src/data/dbConfig.ts}"
url=$(grep -oE 'https://[a-z0-9]+\.supabase\.co' "$config" | head -1)
key=$(grep -oE 'sb_publishable_[A-Za-z0-9_-]{20,}' "$config" | head -1)

body=$(mktemp)
trap 'rm -f "$body"' EXIT
failed=0

# ask <table> <column>: sets $code, and leaves the answer in $body
ask() {
  code=$(curl -sS --max-time 30 --retry 3 --retry-delay 10 -o "$body" -w '%{http_code}' \
    -H "apikey: $key" "$url/rest/v1/$1?select=$2&limit=1") || code=000
}

for query in "teams id" "skorapp checked_at"; do
  read -r table column <<< "$query"
  ask "$table" "$column"
  if [ "$code" = 200 ] && [ "$(cat "$body")" != "[]" ]; then
    echo "OK    $table answers"
  else
    echo "GAGAL $table: HTTP $code. Database mungkin ke-pause: buka dashboard Supabase, lalu Resume project."
    failed=1
  fi
done

for query in "matches id" "scorers user_id"; do
  read -r table column <<< "$query"
  ask "$table" "$column"
  if [ "$code" = 401 ] || [ "$code" = 403 ] || { [ "$code" = 200 ] && [ "$(cat "$body")" = "[]" ]; }; then
    echo "OK    $table is hidden from guests"
  elif [ "$code" = 200 ]; then
    echo "GAGAL $table bisa dibaca tanpa login. Jalankan npm run db:setup untuk memasang ulang aturan RLS."
    failed=1
  else
    echo "GAGAL $table: HTTP $code"
    failed=1
  fi
done

exit "$failed"
