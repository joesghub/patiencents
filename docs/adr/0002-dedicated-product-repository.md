# ADR-0002: Put Patiencents in its own dedicated repository

## Date and status
2026-11-11. Accepted.

## Context
Work so far lives in the `AI-Development-Residency` repository, a **coursework**
repo organized by week (`week-1-claude-skills`, `week-2-product-requirements`,
`week-4-adhd-budgeting-app`). Shared Claude tooling (`.claude/`) sits at the repo
root. The Week 4 folder currently holds only `docs/` (ADR-0001 and the
architecture doc); no application code exists yet.

We are about to add real product code — an Expo/React Native app, a Vercel
backend tier, and Supabase database migrations. That raised a boundary question
(flagged in review): should `week-4-adhd-budgeting-app` become the app root, or
should Patiencents get a clean, dedicated home?

Two forces pull in opposite directions:

- A **coursework** repo is organized for *submission* — by week, each folder a
  deliverable.
- A **product** repo is organized for *building and deploying* — by tier, with a
  clean root that deploy tools can point at.

Concrete pressures:

1. **Deploy tooling expects a repo root.** Vercel, EAS (Expo builds), and the
   Supabase CLI all assume the project sits at the root of a repository. If the
   app lives several folders deep inside coursework, every deploy config must be
   told "the app is actually over here" — permanent friction.
2. **Mixing concerns gets cumbersome.** Coursework, product documents, Claude
   tooling, mobile code, backend code, and database migrations at the same level
   become hard to navigate and reason about.
3. **The product is meant to outlive the residency.** A stated goal is to
   operate and maintain Patiencents independently afterward. A product that
   outlives its course wants its own repository, not a subfolder of coursework.

## Options

- **Option 1: Make `week-4-adhd-budgeting-app` the app root, in the coursework repo.**
  - Good: one repository for everything; nothing to move or re-clone; coursework
    and product history stay together.
  - Bad: deploy configs must point several folders deep, forever; coursework and
    product stay mixed; the product can't cleanly outlive the course; shared
    `.claude/` tooling at the root blurs which repo owns what.

- **Option 2: Give Patiencents its own dedicated repository.**
  - Good: clean repository root for Vercel / EAS / Supabase; clear separation of
    coursework from product; the product can be maintained, shared, and deployed
    on its own after the residency; its own issues, history, and README.
  - Bad: a second repository to create and push to; the existing `docs/` (ADRs +
    architecture) must move into it; the Week 4 coursework folder needs a pointer
    back to the new repo so the deliverable is still findable.

- **Option 3: Flatten — make the whole `AI-Development-Residency` repo the app.**
  - Good: cleanest possible deploy root with no second repository.
  - Bad: reorganizes the existing coursework submission structure (week-1,
    week-2) by shoving it into an archive; mixes the residency's identity with the
    product's; disruptive to a repo that is also a graded deliverable.

## Decision
Take **Option 2**: create a dedicated repository, `patiencents`, as the home for
all product code and product documentation.

Planned internal structure (tier-oriented, clean root):

```
patiencents/
├─ apps/
│  └─ mobile/        # Expo + React Native app (Tier 1)
├─ api/              # Vercel backend / logic (Tier 2)
├─ supabase/         # migrations + seed (Tier 3)
├─ docs/
│  └─ adr/           # ADRs move here (0001, 0002, …)
└─ README.md
```

The `docs/` written so far (ADR-0001, ADR-0002, the architecture doc) move into
the new repo, since they are **product** artifacts. The Week 4 coursework folder
keeps a short `README.md` that points to the `patiencents` repo and names it as
the Week 4 deliverable, so the course submission still leads a reader to the work.

## Consequences
**What gets easier:**
- Vercel, EAS, and Supabase all operate against a clean repository root — no
  nested-path configuration.
- Coursework and product are cleanly separated; each repo has one job.
- Patiencents can be deployed, shared, and maintained on its own after the
  residency, matching the independent-maintenance goal.

**What gets harder / the trade-offs:**
- There are now two repositories to manage; commits for the product go to
  `patiencents`, not the coursework repo.
- The existing `docs/` must be moved (not copied twice), and a pointer README
  left behind in Week 4 so the deliverable is still discoverable.
- Product history starts fresh in the new repo; the few existing doc commits stay
  in the coursework repo's history unless deliberately carried over.

**Next steps:**
1. Create the `patiencents` repository (local `git init`, then a matching empty
   GitHub repo, then push).
2. Move `docs/` into it; leave a pointer `README.md` in `week-4-adhd-budgeting-app`.
3. Scaffold the Expo app into `apps/mobile` (ADR-0003 to follow for React Native
   + Expo, then Paper, Supabase, Vercel, Plaid, scheduler).

## Note on ADR numbering
This decision takes **0002**. The platform ADRs previously queued at 0002–0007
in the architecture doc shift down by one (React Native + Expo becomes 0003, and
so on). The queue table in `architecture.md` is updated to match.
