# ADR-0006: Manage the schema as hand-written SQL migrations applied via the dashboard, not the Supabase CLI

## Date and status
2026-11-12. Accepted.

## Context
The standard Supabase workflow uses the **Supabase CLI** to create migration
files, run a local database, and push migrations to the cloud (`supabase init`,
`link`, `db push`).

On the development machine, the CLI does not run. Supabase's CLI (v3+) is
compiled with **Bun**, which requires a CPU with **AVX** instructions. This
machine's CPU has no AVX, so the CLI crashes immediately (`Illegal instruction`).
We confirmed this directly: the v2.122.1 release bundles a Bun `supabase` binary
plus a Go `supabase-go` binary, but the Go one only carries `db` and `functions`
— it lacks `login`, `init`, and `link`, so the full CLI workflow is unavailable
without Bun. Hunting for an older, fully-Go CLI release is fragile and risks
drift from the current Supabase platform.

We still want what the CLI's migration feature gives us: **version-controlled,
reviewable schema changes in the repo.** We need a way to get that without a
binary this hardware can't run.

## Options

- **Option 1: Use the Supabase CLI normally.**
  - Good: the supported, automated workflow (`db push`, local `supabase start`,
    generated migration timestamps).
  - Bad: **does not run on this hardware** (Bun needs AVX; CPU has none). Blocked.

- **Option 2: Install an older, pre-Bun (all-Go) CLI release.**
  - Good: might restore `login`/`init`/`link` without Bun.
  - Bad: version archaeology (asset names and availability vary by release); an
    old CLI can drift out of sync with the current platform; fragile and
    uncertain.

- **Option 3: Write SQL migration files in the repo and apply them by hand via
  the dashboard SQL Editor.**
  - Good: keeps version-controlled, reviewable migrations and seed in the repo
    (the actual goal); **zero dependency** on a binary this hardware can't run;
    teaches SQL/DDL/RLS directly rather than hiding it behind a tool; works today.
  - Bad: no `supabase db push` automation and no local `supabase start` (local
    Postgres via Docker); migrations are applied manually, which needs discipline
    (run in order, once each); no CLI-generated timestamps.

## Decision
Take **Option 3.** Keep schema changes as numbered `.sql` files under
`supabase/migrations/` and sample data in `supabase/seed.sql`, all committed to
the repo. Apply each by pasting it into the Supabase **dashboard SQL Editor** and
running it. This preserves the real benefit of the CLI's migration feature —
version-controlled, reviewable schema history — without depending on a CLI that
cannot run on this machine, and it keeps the SQL visible for learning.

Conventions:
- Migrations use readable sequential names (`0001_init_schema.sql`, …) since we
  apply them by hand; run them in order, once each.
- Prefer idempotent/defensive SQL where it helps re-runnability.
- `seed.sql` is re-runnable (clears the demo user's rows first).

## Consequences
**What gets easier:**
- Unblocked immediately; no fight with hardware or binary versions.
- Full, reviewable migration + seed history lives in the repo.
- Direct exposure to the SQL (DDL, RLS policies, triggers), which aids learning.

**What gets harder / the trade-offs:**
- No automated `db push`; each migration is applied by hand in the SQL Editor.
- No local Supabase stack (`supabase start`); we work against the cloud project.
- Requires discipline to apply migrations in order and exactly once, and to keep
  the repo files in sync with what has actually been run.

**Revisit when:** the toolchain changes (e.g. a non-Bun CLI, or development moves
to a machine with AVX / a cloud dev environment). At that point we can adopt the
CLI and import the existing SQL as its migration history.
