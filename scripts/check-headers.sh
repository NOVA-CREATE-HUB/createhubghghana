#!/usr/bin/env bash
# Security-header gate for the web app (docs/QUALITY-GATES.md, section 6).
#   bash scripts/check-headers.sh http://localhost:3000
# Checks a public page and an admin page. HSTS is only required over https.
set -uo pipefail
BASE="${1:-http://localhost:3000}"
fail=0

check() {
  local path="$1" headers
  headers=$(curl -s -D - -o /dev/null "$BASE$path" | tr -d '\r' | tr 'A-Z' 'a-z')
  echo "── $path"
  for h in "content-security-policy:" "x-content-type-options: nosniff" "referrer-policy:" "permissions-policy:"; do
    if grep -q "^$h" <<<"$headers"; then echo "  ok   $h"; else echo "  MISS $h"; fail=1; fi
  done
  if grep -q "^content-security-policy:.*frame-ancestors" <<<"$headers" || grep -q "^x-frame-options:" <<<"$headers"; then
    echo "  ok   clickjacking protection (frame-ancestors / x-frame-options)"
  else echo "  MISS clickjacking protection"; fail=1; fi
  if [[ "$BASE" == https://* ]]; then
    grep -q "^strict-transport-security:" <<<"$headers" && echo "  ok   hsts" || { echo "  MISS strict-transport-security"; fail=1; }
  fi
  if grep -q "^x-powered-by:" <<<"$headers"; then echo "  LEAK x-powered-by"; fail=1; fi
}

check "/"
check "/admin/login"
exit $fail
