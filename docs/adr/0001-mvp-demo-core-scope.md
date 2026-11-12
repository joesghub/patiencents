# ADR-0001: Build an MVP demo-core slice before the full MVP #1 backlog

## Date and status
2026-11-06. Accepted.

## Context
Patiencents is being built solo in roughly one week (Week 3/4 of the residency).
The Week 2 backlog defines "MVP #1" as about 150 tickets across Epics 0–4:
auth, Plaid bank linking, CSV import, the three buckets, Today's Budget, the
Budget Breakdown, the Patience Pot with a midnight daily-close and a 3-day
confirmation recalculation, the wishlist with a link reader, Buy Day scheduling,
transaction matching, Kept Your Patience, milestone notifications, welcome-back,
and a full timezone-aware scheduled-jobs engine with a daily notification cap.

That is a complete 1.0, not a one-week MVP. Two things make it risky to build
as written:

1. **Volume.** ~150 tickets solo in a week is not realistically finishable, and
   a half-built app that never reaches a demoable state fails the course's real
   goal — shipping something that runs.
2. **Invisible effort.** The hardest, most bug-prone work (timezone-aware
   scheduled jobs, the 3-day confirmation recalc, notification capping and
   milestone de-duplication, Plaid's OAuth + token encryption) is also the
   *least* visible in a demo. Most of the week could sink into plumbing a grader
   never sees.

We need an explicit line between "must build" and "nice to have" that keeps the
week finishable while still exercising every course learning objective: a native
app tier, a backend tier, a database tier, row-level security, and deployment.

## Options

- **Option 1: Build the entire MVP #1 backlog as written.**
  - Good: complete product; every feature present; matches the Week 2 scope
    exactly.
  - Bad: unrealistic solo in a week; high chance of a half-finished,
    non-demoable app; most effort goes into invisible scheduling/matching
    plumbing; the learning objectives are at risk if nothing actually ships.

- **Option 2: Build a trimmed "demo-core" slice first, add stretch layers only
  if time allows.**
  - Good: proves the core patience loop end-to-end; finishable in a week; still
    exercises all course tiers (app / backend / DB / RLS / deploy); demoable at
    every step; seeded data removes external dependencies that could block
    progress.
  - Bad: live Plaid, matching, confirmation jobs, the notification engine, and
    welcome-back are deferred, so the demo won't show the full product; requires
    discipline to avoid scope creep back toward Option 1.

- **Option 3: Cut features ad hoc as time runs out, with no plan.**
  - Good: no upfront planning needed.
  - Bad: likely ends mid-feature with nothing coherent; no defensible story for a
    grader; the parts that get cut are decided by panic, not value.

## Decision
Take Option 2. Build a **demo-core slice first**, in this order:

> auth → seeded transactions → three buckets (Bills / Essentials / Usuals) →
> Today's Budget → Patience Pot → wishlist → one Buy Day

Use **seeded / fixture transactions as the primary data path** for demo-core;
no live Plaid is required to demo the loop. Everything else in MVP #1 — live
Plaid, CSV import, transaction matching, the 3-day confirmation job, the full
notification engine and daily cap, milestone notifications, Kept Your Patience,
welcome-back, and the Budget Breakdown — is a **labeled stretch layer**, added
only after demo-core works end-to-end.

Time-based jobs (daily close, recalculations) are written as plain callable
functions with manual "run now" triggers first; real scheduling (cron) is wired
**last**, so scheduling complexity never blocks visible progress.

## Consequences
**What gets easier:**
- The week becomes finishable, with a runnable, demoable app at every step.
- Every course tier is still exercised: Expo native app, a backend, Supabase DB,
  RLS (still tested with two accounts to confirm data isolation), and a deploy.
- No external API (Plaid) can block progress, because seeded data is the default.

**What gets harder / the trade-offs:**
- The demo will not show the complete product; several Week 2 tickets explicitly
  slip to "stretch" or to the MMP.
- It takes discipline to resist scope-creeping back into the full backlog.
- Seeded data hides the cold-start / empty-state experience (empty Pot, no
  transactions, no wishlist). Because that first impression is make-or-break for
  the ADHD audience, **empty states must be designed deliberately**, not left as
  an afterthought.

**Next steps:**
1. Scaffold the Expo + React Native Paper app (its own ADR to follow).
2. Create a seed / fixture transaction set to populate every demo-core feature.
3. Build the demo-core features in the order above.
4. Only once demo-core runs end-to-end, evaluate which stretch layers fit in the
   remaining time.

This ADR frames the platform ADRs that follow it — React Native + Paper,
native-over-web, Supabase, Vercel, and Plaid Sandbox + seeded data — which take
numbers 0002 onward.
