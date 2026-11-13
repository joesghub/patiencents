# Patiencents — Architecture & Build Plan (Demo-Core)

> **Status:** Living document. Written before any code (Week 3/4, step 5 of the build plan).
> **Scope:** This describes the **demo-core** build. The deferred, full-product scope is
> recorded in [ADR-0001](adr/0001-mvp-demo-core-scope.md). The v3 vision, scope, and backlog
> remain the complete product definition — this doc does not replace them.
> **Last updated:** 2026-11-06.

---

## 1. Purpose

A map to build against. It answers three questions:

1. **Where does each piece of the app live?** (the three tiers)
2. **In what order do we build?** (demo-core vs. the full MVP #1)
3. **What rhythm do we build each feature in?** (data → logic → screen)

---

## 2. The three tiers — what lives where

The app is split into three layers. Each has one job.

```
┌─────────────────────────────────────────────────────────┐
│  TIER 1 — The app on the phone   (React Native + Expo)   │
│  Screens, navigation, Paper (Material Design) components. │
│  Shows numbers; collects taps. Holds NO secrets.         │
└───────────────┬─────────────────────────────────────────┘
                │ HTTPS calls
                ▼
┌─────────────────────────────────────────────────────────┐
│  TIER 2 — The backend / logic    (Vercel)                │
│  The "brains": calculations, rules, scheduled jobs,      │
│  anything that must be trusted or touch a secret key.    │
│  e.g. Today's Budget math, daily close, (later) Plaid.   │
└───────────────┬─────────────────────────────────────────┘
                │ SQL
                ▼
┌─────────────────────────────────────────────────────────┐
│  TIER 3 — The data               (Supabase / Postgres)   │
│  Tables + rows, user auth, and row-level security (RLS). │
│  The single source of truth. Where seeded data lives.    │
└─────────────────────────────────────────────────────────┘
```

**Rules of thumb for where code goes:**

- **Does it touch a secret (Plaid key, admin key) or must it be trusted (money math,
  scheduled jobs)?** → Tier 2 (Vercel).
- **Is it a simple authed read/write the user is allowed to do directly** (e.g. "add a
  wishlist item", "list my wishlist")? → the app can talk straight to Tier 3 (Supabase),
  with RLS enforcing that the user only sees their own rows.
- **Is it a screen or a tap?** → Tier 1.

### Why Postgres / Supabase (summary — full reasoning in ADR-0005)

The data is relational (users → transactions → buckets → pot → wishlist → Buy Days), it's a
money app that needs transactional correctness, the features are aggregations (`SUM`, `AVG`),
and Postgres gives **row-level security** for data isolation. Supabase is managed Postgres
bundled with auth, RLS, and migrations — so the database and its host are one decision.

---

## 3. How we build: vertical slices, not horizontal layers

We do **not** build all the data, then all the logic, then all the screens. We build **one
feature at a time**, and each feature cuts down through all three tiers:

```
Feature: "Today's Budget"
  ├─ Data (Supabase):  transactions table + seeded rows
  ├─ Logic (Vercel):   calculation that turns rows into one daily number
  └─ Screen (React):   home screen that shows the number
```

Then the next feature, top to bottom, again. Within each slice the rhythm is **data → logic
→ screen**: decide the table shape, write the rule, then show it. One global **foundation**
(auth, base tables, RLS) is laid *before* the first feature slice.

---

## 4. Build order

### 4a. Full MVP #1 order (the complete product — from the backlog `Build Phase`)

For reference. This is what we are *deferring* most of; see ADR-0001.

1. **Phase 0 — Foundation:** project setup, auth, RLS/security, native install + push
   notifications, the full scheduled-jobs engine + KPI tracking.
2. **Phase 1 — Money tracking:** onboarding, **Plaid**, CSV import, three buckets, Today's
   Budget, morning notification, Budget Breakdown.
3. **Phase 2 — Pot & Wishlist:** daily close + Patience Pot (with 3-day confirmation),
   wishlist, Buy Days, matching, Kept Your Patience, milestone notifications.
4. **Phase 3 — Comebacks:** welcome-back, stress check-in, monthly recap.

### 4b. Demo-core order (what we actually build first)

A thin vertical line straight down through Phases 0→1→2, skipping the expensive, invisible,
or externally-dependent parts.

| # | Step | Tiers touched | Notes |
|---|------|---------------|-------|
| 0 | **Scaffold** Expo + Paper app; create Supabase project | 1, 3 | Step 4 of the build plan. ADR-0003 (native), ADR-0004 (Paper). |
| 1 | **Auth + foundation:** sign-up / login, `profiles` table, **RLS** | 1, 2, 3 | Skip push + scheduled-jobs engine for now. |
| 2 | **Seed the data:** transactions + buckets tables, seed fixture transactions | 3 | **Replaces all of Plaid + CSV.** Your data-first starting point. |
| 3 | **Three buckets:** sort seeded transactions into Bills / Essentials / Usuals | 2, 3 | |
| 4 | **Today's Budget:** the calculation + the home screen | 1, 2, 3 | First full top-to-bottom slice. |
| 5 | **Patience Pot:** pot ledger + a **manually-triggered** daily close | 1, 2, 3 | Skip the 3-day confirmation recalc. |
| 6 | **Wishlist:** add + list items | 1, 3 | Simple authed reads/writes; app ↔ Supabase. |
| 7 | **One Buy Day:** compute an affordable date from the projected pot | 1, 2, 3 | Proves the full patience loop. |

### 4c. How demo-core differs from the full MVP — and why

- **Skips most of Phase 0 up front** (push, full cron, KPI views) to reach something
  *visible* faster.
- **Replaces Plaid + CSV with seeded rows** — the single biggest shortcut. No external API
  can block progress.
- **Uses manual "run now" triggers** instead of the real scheduled-jobs engine; real cron is
  wired last, only if time allows.
- **Drops** matching, the 3-day confirmation, the notification engine, milestones,
  Kept Your Patience, welcome-back, and the Budget Breakdown — all **stretch** layers.

---

## 5. End-to-end example: "Today's Budget"

How one number travels through all three tiers:

1. **Tier 3 (Supabase):** seeded `transactions` rows exist, each sorted into a bucket.
2. **Tier 2 (Vercel):** a function runs the calculation —
   `(income − Bills − estimated Essentials − Usuals spent − Pot additions) ÷ days until payday`
   — reading rows from Supabase and returning one number.
3. **Tier 1 (React Native):** the home screen calls that function and shows the number, the
   Pot, and the next Buy Day, in calm Paper components (no red).

---

## 6. Decisions still to record (ADR queue)

| ADR | Decision |
|-----|----------|
| 0001 | ✅ MVP demo-core scope (written) |
| 0002 | ✅ Dedicated `patiencents` repository for the product (written) |
| 0003 | ✅ React Native + Expo, over a web app (native-over-web) (written) |
| 0004 | ✅ React Native Paper as the design system (written) |
| 0005 | ✅ Supabase (Postgres) for database + auth + RLS (written) |
| 0006 | ✅ SQL migrations applied via dashboard, not the CLI (written) |
| 0007 | ✅ Buy Day as a live projection (ETA from savings rate) (written) |
| 0008 | Vercel for the backend / API tier |
| 0009 | Plaid Sandbox + seeded data (seeded is primary for demo-core) |
| 0010 | Scheduler with manual "run now" triggers |

Each is written **when the choice is actually made**, not in advance.
