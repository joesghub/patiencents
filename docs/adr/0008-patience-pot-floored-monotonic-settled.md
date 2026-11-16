# ADR-0008: Patience Pot deposit is floored, monotonic, and confirmation-settled

## Date and status
2026-11-16. Accepted.

## Context
The **Patience Pot** holds the money a user saves by spending under their daily
budget (ADR-0001 demo-core; it funds the Buy Day projection in ADR-0007). Before
writing the pot calculation, three questions had to be settled, because each one
changes what the code and its tests must do:

1. **What is a day's pot deposit?** The leftover between the daily budget and
   what was actually spent that day.
2. **What happens on a day the user *overspends*** (spent more than the budget)?
   Does the pot go negative, or is it floored?
3. **When is a deposit *real*?** Card transactions settle in ~2-3 days
   (`pending` → `confirmed`). A number computed from money that hasn't finished
   moving is not yet final.

These matter because Patiencents serves people with ADHD, where a calm,
shame-free experience is a core value (ADR-0001), and because a budgeting app
must be honest about money (reliability is non-negotiable).

## Options

- **Option 1: Pot absorbs overspend (can go negative).** An overspend day
  subtracts from the pot.
  - Good: the pot alone tells the full story, including how badly a day went.
  - Bad: **double-counts the overspend.** Overspending already lowers
    `available`, so the *next* daily budget drops automatically — the user is
    already corrected by a tighter budget. Docking the pot too punishes the same
    mistake twice. It also lets the pot fall, creating a "you went backwards"
    shame moment.

- **Option 2: Pot floored at zero, monotonic (chosen).** An overspend day
  deposits `0`; the pot never decreases from daily activity. The *budget*
  absorbs the overspend by recalculating lower.
  - Good: no double-counting — the correction lives in one place (the budget);
    the pot is a calm, only-ever-growing trophy; matches the no-shame ethos.
  - Bad: the pot is **lossy** about overspending — from the pot alone you cannot
    tell a break-even day from a blowout day (that detail, if ever needed, must
    be recomputed from transactions).

- **Option 3 (settlement): count everything immediately.** Treat `pending` the
  same as `confirmed`.
  - Good: simplest; one number.
  - Bad: claims savings that can still evaporate if a pending charge clears —
    dishonest about a number the user emotionally relies on.

## Decision
A day's pot deposit = `max(0, dailyBudget − confirmedSpendingThatDay)`.

- **Floored and monotonic.** Overspend deposits `0`; the pot never goes
  backward. The budget — not the pot — absorbs overspend, by recalculating lower
  on following days. The pot and the budget are two views of one pool; the
  correction belongs in the budget only.
- **Confirmation-settled, shown as a confirmed balance plus an itemized
  forecast.** The *official* pot balance sums only the deposits of **fully
  settled days** (every transaction that day is `confirmed`), shown with an
  **"as of" date** = the last fully-settled day. Days that still have pending
  transactions are not summed in; instead each is listed as an **incoming
  contribution** with the **date it will settle** (the settlement date of that
  day's last pending transaction). A day's contribution is provisional until the
  whole day settles, because a still-pending debit can still lower that day's
  spending and shrink the deposit. Example: confirmed `$65` as of Nov 13;
  incoming `+$12` landing Nov 17, `+$8` landing Nov 18; projected `$85` by
  Nov 18. The confirmed number is the truth; the forecast is motivation.
- **Income is ignored** when summing a day's spending (same rule as the daily
  budget).

**The governing principle (and why the budget points the other way).** Both
numbers "err low" so the app never over-promises — but that means *opposite*
filters, because one is a limit and the other is an achievement:

| Number | What it is | Cautious means | Pending treatment |
|---|---|---|---|
| Daily budget | a **ceiling** (max to spend) | assume pending debits *will* clear → keep the ceiling low | **include** pending |
| Patience Pot | a **trophy** (what you saved) | don't claim savings that might vanish | **exclude** pending (projection aside) |

Both recalculate to their final value once transactions settle. The pot and the
budget are therefore **eventually consistent** by design, not by accident.

## Consequences
**What gets easier:**
- The pot calculation stays a **pure function** fed a filtered list of
  transactions — the same dependency-injection shape as `daysUntilPayday(today)`.
  Confirmed-only vs projected is just *which rows you pass in*, not two
  functions: `computePotDeposit(rows.filter(confirmed))` vs
  `computePotDeposit(rows)`. Trivially testable.
- No negative-balance / "pot went down" logic or UI to design.
- The overspend correction already exists for free inside the budget formula.

**What gets harder / the trade-offs:**
- The data model needs a **`status`** on transactions (`pending` | `confirmed`),
  a schema addition via a migration. The seed data should include at least one
  `pending` row so the projection path is exercised.
- The pot is **lossy** about overspend; a future "you overspent by $X" feature
  must recompute from transactions, not read the pot.
- The itemized forecast means `computePotDeposit` must return **per-day**
  deposits (`{date, amount, settlesOn, status}`), not one sum. The pure function
  stays per-day; the **screen** does the aggregation — sum the settled days into
  the confirmed balance, list the unsettled days as incoming. (The display shape
  drives the data shape here, not the reverse.)

**Next steps:**
1. Add `status` to the `transactions` table (migration); seed a `pending` row.
2. Build `dailySpending(transactions, date)` — filter by date, drop income.
3. Build `computePotDeposit(dailyBudget, dailySpending)` → `max(0, budget − spent)`.
4. Tests: floor-at-0 (overspend), break-even = 0, spent-nothing = whole budget,
   income ignored, confirmed-only vs projected via the injected filter.
5. Wire the budget to **include** pending spending; show the pot's confirmed
   balance (with "as of" date) plus the itemized incoming contributions (each
   with its settlement date).
