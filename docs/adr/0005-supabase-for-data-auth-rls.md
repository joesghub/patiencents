# ADR-0005: Use Supabase (Postgres) for the database, auth, and row-level security

## Date and status
2026-11-12. Accepted.

## Context
Patiencents needs three things that often come as separate decisions: a
relational database (users → transactions → buckets → pot → wishlist), user
authentication (sign-up / login), and strict per-user data isolation so one user
can never read another's financial data. ADR-0001 already committed to exercising
a real database tier with RLS and testing isolation with two accounts.

We needed to pick a data platform that covers all three without stitching
together a database host, a separate auth provider, and a hand-rolled
authorization layer — which would be slow to build and easy to get wrong on
security, in a one-week solo build.

## Options

- **Option 1: Supabase (managed Postgres + built-in Auth + RLS).**
  - Good: real Postgres (relational fit, `SUM`/`AVG` aggregations, transactional
    correctness for money); **auth is built in** (GoTrue: email/password + OAuth);
    **row-level security** is a first-class Postgres feature Supabase exposes
    directly; auto-generated REST/realtime APIs and client libraries; a dashboard
    + SQL editor; generous free tier. One product covers DB + auth + host +
    authorization — a single decision.
  - Bad: some vendor lock-in (auth schema, RLS policy style, client SDK); RLS has
    a learning curve; the local CLI depends on Bun (a real problem on this
    hardware — see ADR-0006).

- **Option 2: Firebase (Firestore + Firebase Auth).**
  - Good: mature, great auth, generous free tier, real-time by default.
  - Bad: **NoSQL document store** — a poor fit for our relational, aggregation-
    heavy money data; security rules are a bespoke language, not SQL; weaker
    transactional guarantees for financial math. ADR-0001's reasoning already
    favored Postgres.

- **Option 3: Self-managed Postgres (RDS / Fly / Railway) + a separate auth
  provider (Auth0/Clerk) + custom authorization.**
  - Good: maximum control; no single-vendor coupling.
  - Bad: three services to wire together and operate; authorization becomes our
    code to write and secure; far more setup than a one-week build can afford;
    more places to get security wrong.

## Decision
Take **Option 1: Supabase.** It gives us managed **Postgres** (the right engine
for relational, money-accurate, aggregation-based data), **built-in auth**, and
**row-level security** as a first-class feature — the exact three things the
product needs — behind one dashboard, with a free tier that covers the build.
Crucially, RLS lets the mobile app talk to the database **directly** for simple
authed reads/writes (with `auth.uid()` policies enforcing isolation), so not
every operation needs a backend endpoint.

Auth is email/password for demo-core (OAuth like Google is available later
without changing the model). Every user-owned table carries a `user_id` and an
RLS policy keyed on `auth.uid()`; a trigger auto-creates a `profiles` row on
signup.

## Consequences
**What gets easier:**
- One platform covers database, auth, and authorization — much less to build.
- RLS gives provable per-user isolation (testable with two accounts, per ADR-0001).
- The app can read/write simple data straight from Supabase; the backend tier is
  reserved for trusted logic and secrets (ADR to come for Vercel).
- Real Postgres means the money math and aggregations behave correctly.

**What gets harder / the trade-offs:**
- Vendor coupling to Supabase's auth schema, RLS style, and client SDK.
- RLS must be written carefully — an RLS-on table with no policy returns nothing,
  and a wrong policy is a security bug.
- The official CLI is unusable on this machine (Bun/AVX); the migration workflow
  is handled differently — see ADR-0006.

**Next steps:**
1. Define the schema, RLS policies, and signup trigger (done: migration 0001).
2. Seed demo data (done: seed.sql).
3. Connect the app via `@supabase/supabase-js` and build auth (done).
4. Build features on top (Today's Budget, pot, wishlist), using RLS for isolation.
