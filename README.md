# Patiencents

An ADHD-friendly budgeting app that turns impulse spending into patient saving:
it shows one calm **Today's Budget** number, routes restraint into a **Patience
Pot**, and schedules a **Buy Day** for the things on your wishlist.

Built in the AI Development Residency (Week 4) as a native mobile app.

## Architecture (three tiers)

| Tier | Tech | Job |
|------|------|-----|
| 1 — App | Expo + React Native (+ Paper) | Screens and taps, on iOS/Android |
| 2 — Backend | Vercel | Trusted logic: budget math, scheduled jobs, secrets |
| 3 — Data | Supabase (Postgres) | Tables, auth, row-level security — source of truth |

Full reasoning, build order, and decisions are in [`docs/`](docs/):
- [`docs/architecture.md`](docs/architecture.md) — tiers, build order, demo-core plan
- [`docs/database.md`](docs/database.md) — schema + ER diagram (Tier 3)
- [`docs/adr/`](docs/adr/) — Architecture Decision Records

## Repository layout

```
apps/mobile/   Expo + React Native app (Tier 1)
api/           Vercel backend / logic (Tier 2)
supabase/      Migrations + seed data (Tier 3)
docs/          Architecture doc + ADRs
```

## Status

Early build. Scope for the first demo is the **demo-core** slice recorded in
[ADR-0001](docs/adr/0001-mvp-demo-core-scope.md):
auth → seeded transactions → three buckets → Today's Budget → Patience Pot →
wishlist → one Buy Day.
