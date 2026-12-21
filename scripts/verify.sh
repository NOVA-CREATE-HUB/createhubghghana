#!/usr/bin/env bash
# Mechanical pre-push gates (docs/QUALITY-GATES.md sections 2, 3 and 6).
# Gates 1 (sync), 4 (code review) and 5 (every-role walk) need judgement and are not here.
#
#   pnpm verify            static gates + API tests + builds + security scans
#   pnpm verify --live     also the site crawl/axe gate, the e2e suite and header checks,
#                          against a stack already running on :3000/:4000
set -uo pipefail
export PATH="$HOME/.local/bin:$HOME/.local/node/bin:$PATH"
cd "$(dirname "$0")/.."

LIVE=0
[[ "${1:-}" == "--live" ]] && LIVE=1
failed=()
step() {
  local name="$1"; shift
  printf '\n\033[1m▶ %s\033[0m\n' "$name"
  if "$@"; then printf '\033[32m✓ %s\033[0m\n' "$name"; else printf '\033[31m✗ %s\033[0m\n' "$name"; failed+=("$name"); fi
}

no_schema_drift() {
  pnpm --filter api db:generate >/dev/null || return 1
  local dirty
  dirty=$(git status --porcelain apps/api/drizzle)
  [[ -z "$dirty" ]] || { echo "drizzle-kit generated a migration that is not committed:"; echo "$dirty"; return 1; }
}

no_secrets_staged() {
  local bad
  bad=$(git diff --cached --name-only | grep -E '(^|/)\.env($|\.)|\.pem$|\.key$|credentials|service-account|seed-credentials' | grep -v '\.env\.example$')
  [[ -z "$bad" ]] || { echo "refusing: secret-looking files staged:"; echo "$bad"; return 1; }
}

trivy_scan() {
  docker run --rm -v "$PWD":/src aquasec/trivy:latest fs --quiet \
    --scanners vuln,secret,misconfig --severity HIGH,CRITICAL \
    --skip-dirs /src/node_modules --skip-dirs /src/apps/web/.next --skip-dirs /src/storage \
    --exit-code 1 /src
}

step "typecheck (workspace)"        pnpm -r typecheck
step "lint incl. sonarjs (workspace)" pnpm -r lint
step "api tests (real Postgres)"    pnpm --filter api test
step "no schema drift"              no_schema_drift
step "build api"                    pnpm --filter api build
step "build web"                    pnpm --filter web build
step "semgrep"                      semgrep scan --quiet --error --config p/owasp-top-ten --config p/security-audit --config p/typescript --config p/react apps packages
step "pnpm audit --prod (read-only)" pnpm audit --prod --audit-level high
step "trivy fs (vuln/secret/misconfig)" trivy_scan
step "no secrets staged"            no_secrets_staged

if (( LIVE )); then
  step "site gate: crawl + axe + overflow" pnpm qa:site
  step "e2e journeys (phone/tablet/desktop)" pnpm qa:e2e
  step "security headers"           bash scripts/check-headers.sh "${BASE_URL:-http://localhost:3000}"
fi

echo
if (( ${#failed[@]} )); then
  printf '\033[31mFAILED (%d):\033[0m\n' "${#failed[@]}"; printf '  - %s\n' "${failed[@]}"; exit 1
fi
printf '\033[32mAll gates passed.\033[0m Remaining by hand: sync with origin/main, /code-review, every-role walk in OrbStack.\n'
