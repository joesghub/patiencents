# ADR-0011: Protect `main` by requiring CI checks before merge

## Date and status
2026-11-30. Accepted

## Context
ADR-0010 added a GitHub Actions CI pipeline (unit tests, type check, web build,
skills gate) that runs on every push and pull request. But those checks only
**report** pass/fail — nothing stops a pull request with red checks from being
merged.

This matters because Vercel is git-connected and **auto-deploys `main` to
production** (https://patiencents.vercel.app/) independently of the checks. The
two systems don't know about each other: GitHub Actions runs the checks, Vercel
builds and ships, both reacting to the same push in parallel. So today a broken
change that fails CI could still be merged to `main`, and Vercel would deploy it
to the live app anyway. The checks are advisory, not enforced.

We found this gap during Week 5 manual testing and want to close it.

## Options
- Option 1 — Branch protection rule on `main` requiring the CI checks to pass (chosen):
  - Good: The merge button is disabled until all required checks are green, so a
    failing build can never reach `main` or Vercel production. Turns the existing
    four checks into a real gate with zero new code. Also forces changes to go
    through a pull request, keeping the history reviewable.
  - Bad: Slightly slower — you must open a PR and wait for checks even for a tiny
    fix; a flaky check can block a merge until re-run.
- Option 2 — Leave the checks advisory, rely on discipline:
  - Good: Nothing to configure; fastest to merge.
  - Bad: The one failure mode we care about (shipping a broken build to the live
    app) is exactly the one nothing prevents. Depends on remembering to look.
- Option 3 — Gate the Vercel deploy instead (only deploy after checks pass):
  - Good: Protects production specifically.
  - Bad: More moving parts (Vercel deploy hooks / GitHub Actions deploy), and it
    doesn't stop broken code from landing on `main` — only from deploying. The
    branch is still the thing we want to keep clean.

## Decision
Chose Option 1. A branch protection rule on `main`:
- **Require a pull request before merging** (no direct pushes to `main`).
- **Require status checks to pass before merging**, with the four CI jobs —
  **Unit tests**, **Type check**, **Web build**, **Skills gate** — marked
  required.
- **Require branches to be up to date before merging** so a check can't pass
  against stale code.

Administrator bypass is left **enabled** for now (solo project), so the rule
guides rather than hard-locks; it can be tightened later if others contribute.

## Consequences
- A pull request with any failing check cannot be merged — the broken-build path
  to Vercel production is closed.
- Every change to `main` now goes through a PR, which fits the branch → PR →
  merge workflow already in use.
- Small fixes cost a PR + a short wait for checks; acceptable for the safety.
- Required check names are tied to the job `name:` fields in `ci.yml`; renaming a
  job there means updating the required-checks list in the rule, or the rule will
  wait forever on a check that no longer reports.
- A future contributor model may warrant turning off admin bypass and requiring a
  review approval.
