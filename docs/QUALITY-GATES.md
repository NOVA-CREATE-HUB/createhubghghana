# Quality gates: run before every push

These are adapted from the team's NLEMS pre-push rules. Kalayi's global hook (`~/.claude/hooks/prepush-gate.sh`) blocks `git push` until `~/.claude/prepush/createhubghghana@<HEAD sha>` exists. Touch that file only after **every** gate below has passed.

Commit, touch the marker, and push in **three separate** shell calls: the hook reads HEAD before the command runs.

`pnpm verify` runs gates 2, 3 and 6 in one go (`scripts/verify.sh`). Gates 1, 4 and 5 need judgement.

## 1. Sync
Merge the latest `origin/main` before you verify.

## 2. CI's checks, run locally
| Check | Command |
|---|---|
| Types (whole workspace, including the contract) | `pnpm -r typecheck` |
| Lint, including the Sonar rule set (`eslint-plugin-sonarjs`) | `pnpm -r lint`. No new warnings. |
| API tests against real Postgres (`createhub_test`) | `pnpm --filter api test` |
| No schema drift | `pnpm --filter api db:generate` must create **no** new migration (`git status apps/api/drizzle` stays clean) |
| Builds | `pnpm --filter api build && pnpm --filter web build` |
| Site gate (crawl, axe WCAG 2.2 AA, overflow 320–2560, page basics) | `pnpm qa:site` with the stack running |
| User journeys on phone, tablet and desktop, Chromium and WebKit | `pnpm qa:e2e` with the stack running, **full suite every time** |
| Coverage on new and changed lines ≥ 80% | `pnpm --filter api test --coverage`, then `uvx diff-cover apps/api/coverage/lcov.info --compare-branch=origin/main --fail-under=80`. Delete `coverage/` before committing. |

## 3. Sonar-type rules (blocking)
- Enforced by `eslint-plugin-sonarjs` in lint.
- Mirrors SonarCloud's new-code gate: maintainability A, coverage ≥ 80% on new code, low duplication.
- These always block:
  - Commented-out code.
  - Cognitive complexity > 15 (split the function into helpers).
  - The same string literal 3 or more times (use a constant).
  - Unused parameters, variables or imports.
  - Nested ternaries.
  - In tests: one call per `expect(...).toThrow` / rejects block, and no asserts combined with `&&`.
- `sonar-project.properties` is committed (same broad-sources, exclude-noise pattern as nlems-frontend), so SonarCloud can be switched on for the repo later with no changes.

## 4. Code review
- Run the `/code-review` skill on the diff at normal effort.
- Fix the real findings.
- Tell Kalayi what it found, and what was fixed or dismissed and why.

## 5. Full stack in OrbStack, every role
- Start the stack with `docker compose up --build`, or `pnpm dev` with the db container.
- Walk **every** role's screens and main flows, not only the changed one, and do it even for dependency bumps:
  - **Public visitor:** home, each programme, apply/register/volunteer/partner/contact forms submitted.
  - **Viewer:** inbox read-only, export hidden and refused.
  - **Contributor:** draft edits, publish refused.
  - **Editor:** edit, preview, publish, unpublish, media, export CSV.
  - **Admin:** users, roles, settings.
- Check at 390 px and 1440 px. **No console errors.**

## 6. Security
| Check | Command |
|---|---|
| SAST (the org's CI rule sets plus local extras) | `semgrep scan --config p/owasp-top-ten --config p/security-audit --config p/typescript --config p/react --error apps packages` |
| Dependencies (read-only) | `pnpm audit --prod`. **Never `audit fix`.** Upgrade the named package by hand, pin it exactly, and only take a release that is at least 7 days old. |
| Filesystem: vulnerabilities, secrets, misconfig | `docker run --rm -v "$PWD":/src aquasec/trivy:latest fs --scanners vuln,secret,misconfig --skip-dirs node_modules --exit-code 1 /src` |
| Staged-file check | No `.env*` except `.env.example`, no credentials, no keys: `git diff --cached --name-only` |
| Response headers on the built web app | CSP, HSTS (in production), X-Content-Type-Options, frame-ancestors, Referrer-Policy, Permissions-Policy: `scripts/check-headers.sh` |

**VAPT-style probes**, on every endpoint touched:
- No session returns 401, and the wrong role returns 403.
- No IDOR: ids in URLs and bodies are authorised against the session's role.
- Client-supplied actor or scope fields (`created_by`, `role`, `status` on public forms) are ignored.
- No existence oracles: login errors are generic, and a 404 and a 403 don't reveal whether a record exists.
- Bad input returns 400, never 500.
- Concurrent writes don't double-file. Autosave uses `expectedUpdatedAt` and returns 409.

## 7. Push hygiene
- Check `gh api user -q .login` is `Kalayi0`, and commits use the noreply email.
- **No Claude attribution** anywhere: no Co-Authored-By, no "Generated with" lines, no session links.
- No secrets in the diff.
- After the push, watch CI until both the CI and Security workflows are green. A red security scan is ours to fix.
- **The remote is the organiser's public repo.** We hold pushes until the deadline unless Kalayi says otherwise, so other teams don't see our work early.
