# ADR-0010: CI pipeline on GitHub Actions with four checks

## Date and status
2026-11-18. Accepted

## Context
The app is built and live on Vercel (Week 4). As it keeps changing, we need
automatic protection so a bad change is caught before it reaches `main` and
auto-deploys. Week 5 requires a CI/CD pipeline on GitHub Actions that runs on
every push, with at least three checks drawn from the MVP requirements, plus a
gate-check on the Week 1 Claude Skills. The repo already has 27 Jest unit tests
(budget, Patience Pot, ledger, Buy Day) and a working web export, so most of the
raw material exists — it just was not being run automatically.

A wrinkle: the three Week 1 skills lived only in the separate coursework repo, so
a push to this app repo could never "break" them. A gate here would be
meaningless unless the skills also live here.

## Options
- Option 1 — One GitHub Actions workflow, four separate jobs (tests, typecheck, web build, skills gate), skills copied into this repo:
  - Good: Each check shows as its own pass/fail status on the commit; over-delivers on the "≥3 checks" bar; the skills gate is meaningful because the skills now live in the repo it guards; all four pass on current code.
  - Bad: Four jobs each reinstall dependencies (slower); the skills are duplicated from the coursework repo and could drift.
- Option 2 — Minimum three checks (tests, typecheck, skills gate), no web build:
  - Good: Fastest; still meets the requirement.
  - Bad: Nothing catches a broken import/bundle before Vercel deploys it — the one failure mode most likely to take the live app down.
- Option 3 — Keep skills in the coursework repo and put the skills gate in that repo's CI instead:
  - Good: No duplication; the gate lives with the files it checks.
  - Bad: Spreads the pipeline across two repos; this app repo would need a different third check; harder to show "the skills are checked" alongside the app.

## Decision
Chose Option 1. A single `.github/workflows/ci.yml` runs on every push and pull
request with four jobs: **Unit tests** (`npm test`), **Type check**
(`npm run typecheck` → `tsc --noEmit`), **Web build** (`npx expo export -p web`,
the same command Vercel runs), and **Skills gate** (`node scripts/check-skills.mjs`,
which validates each `.claude/skills/*/SKILL.md`). The three Week 1 skills were
copied into `.claude/skills/` so the gate actually guards something. The web build
was added over the bare minimum because a broken bundle is the failure most likely
to break the live app, and it is the check that maps most directly to "does the
product still work."

## Consequences
- Every push now gets four independent checks; a red one flags the commit before
  it merges to `main` and deploys.
- Setting up typecheck surfaced (and we fixed) a real type bug in `ledger.ts` and
  required adding `@types/jest` and a `"types": ["jest", "node"]` tsconfig entry.
- The public Expo values are duplicated into the workflow `env` (same as
  `eas.json`); if they ever need rotating, update both places, or move them to
  GitHub repo secrets.
- The copied skills can drift from the coursework-repo originals; if a skill
  changes, update both copies.
- Next: push and watch the checks run, then deliberately break one to confirm a
  failing check actually fails, and add two manual test-case scenarios.
