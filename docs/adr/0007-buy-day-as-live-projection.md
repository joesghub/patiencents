# ADR-0007: Buy Day is a live projection (ETA), not a fixed deadline

## Date and status
2026-11-13. Accepted.

## Context
A **Buy Day** is the celebratory date on which a user can buy a wishlist item,
funded by their **Patience Pot** (the money they saved by spending under budget).
This raised a product question: **what happens if, by the Buy Day, the pot hasn't
saved enough to cover the item's cost?**

The answer depends on what a Buy Day fundamentally *is*. Two models were on the
table, and they behave very differently at the moment of a shortfall. This matters
because Patiencents serves people with ADHD, where a calm, shame-free experience
is a core design value (ADR-0001), and because a budgeting app must be honest
about money (reliability is non-negotiable).

## Options

- **Option 1: Fixed deadline.** The user sets/locks a Buy Day, and on that date we
  check whether the pot covers the cost.
  - Good: concrete, calendar-like commitment; a clear target to aim at.
  - Bad: creates a **failure state** — underfunded on the day — which then needs
    shortfall logic (wait, buy partial, top up, guilt). A "you didn't make it"
    moment runs directly against the app's no-shame ethos.

- **Option 2: Live projection (ETA from savings rate).** We do not set a date and
  check it; we **compute the date from the user's actual saving pace** — "at your
  current rate, you can afford this around <date>" — and it moves as the pace
  changes.
  - Good: **designs the failure state away entirely** (the date is always derived
    from real pace, so it can never "arrive" underfunded); always honest about
    where the user stands; no shame moment; creates a gentle feedback loop (save
    more → reward sooner; spend more → it drifts later); matches the architecture
    doc's existing definition of Buy Day as "an affordable date computed from the
    projected pot."
  - Bad: the date moves, so it feels less like a fixed commitment; requires
    smoothing the savings rate (raw day-to-day is noisy) and a graceful state when
    the rate is ~0; a projection is inherently an estimate, not a promise.

- **Option 3: Hybrid — user sets a target date, app shows projected vs. target.**
  - Good: keeps a committed date *and* an honest projection; can nudge toward the
    goal.
  - Bad: two dates to reconcile and explain; more UI and logic than demo-core
    needs; reintroduces a soft version of the shortfall/"behind schedule" feeling.

## Decision
Take **Option 2: Buy Day is a live projection.** We compute it from how much more
the pot needs and how fast the user is actually saving, and it updates as behavior
changes. The key reframe: **we don't set a date and check it — we derive the date
from the pace**, which removes the "didn't save enough by Buy Day" case by
construction.

Sub-decisions for demo-core:
- **Rate = a smoothed trailing average** of daily pot contributions (e.g., the
  last ~14 days of `pot_entries`), not the raw last day — stabler and kinder.
- **Zero-rate state is explicit:** when the user isn't saving (rate ≈ 0), show
  "Add to your pot to see your Buy Day," never "never."
- **One pot, one focus item:** the pot is a single shared jar; Buy Day projects
  against a single current **focus wishlist item** at a time. Per-item earmarking
  is a stretch, not demo-core.

## Consequences
**What gets easier:**
- No shortfall/failure logic to build or design around — the projection is always
  valid, and the experience stays calm and honest.
- A natural behavioral feedback loop (pace changes → date moves) reinforces the
  app's whole patience premise.
- Buy Day remains a **computed** value (not stored), consistent with the data
  model.

**What gets harder / the trade-offs:**
- We must choose and tune the **smoothing window** for the savings rate, and
  handle the zero-/low-rate state gracefully.
- The data model needs a way to designate the **focus wishlist item** the Buy Day
  is projected against (e.g., a flag/ordering on `wishlist_items`, or a reference
  on `profiles`) — a small schema addition to decide at build time.
- A moving date is less emotionally "committing" than a locked one; if user
  testing shows people want a firm target, revisit Option 3.

**Next steps:**
1. Decide how to mark the focus wishlist item (schema touch-up via a migration).
2. Implement the projection: `remaining = item.price − potBalance`;
   `daysToGo = remaining ÷ smoothedDailyRate`; `buyDay = today + daysToGo`.
3. Handle the zero-/low-rate empty state in the UI.
4. (Stretch) per-item earmarking; an optional "buy now / add a boost" override.
