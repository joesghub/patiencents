# Manual Test Scenarios — Patiencents

Two manual test scenarios, executed against the **live production app**
(https://patiencents.vercel.app/) on 2026-11-21, using a freshly onboarded
account seeded with starter data (monthly income set to $3,200).

Format: pre-conditions → steps → expected result → actual result → pass/fail.

---

## MT-01 — Adding a spending transaction reduces Today's Budget

| Field | Detail |
|---|---|
| **Feature under test** | Today's Budget calculation + Add Transaction |
| **Pre-conditions** | Logged in; on the Home screen; at least 1 day remaining until payday. Home card ("Today's Budget") = **$174.95** before the test. |
| **Steps** | 1. Note the current Today's Budget (**B1 = $174.95**). 2. Tap **+ Add**. 3. Enter amount **$50**, name "GTA 6", a spending bucket, income = **off**. 4. Save. 5. Return to Home. |
| **Expected result** | Today's Budget decreases. Because the Home card shows **remaining today** (today's allowance minus what's already been spent today), a same-day $50 spend lowers it by the full $50. |
| **Actual result** | Today's Budget dropped to **$124.95** (= $174.95 − $50). The transaction "GTA 6 · Nov 21 · confirmed · −$50.00" appeared in the Transactions ledger. |
| **Pass/Fail** | ✅ **PASS** |

**Note:** a manually-added transaction is recorded as **confirmed** immediately
(whereas some seeded transactions are **pending**). This is sensible — a purchase
you log by hand is one you have already made.

---

## MT-02 — Adding a wishlist item produces a Buy Day projection

| Field | Detail |
|---|---|
| **Feature under test** | Wishlist + Buy Day projection |
| **Pre-conditions** | Logged in; account has budget/pot history so a savings rate exists. Patience Pot ≈ **$268** projected ($106.05 confirmed + $162.39 incoming). |
| **Steps** | 1. Go to **Wishlist**. 2. Add an **affordable** item ($120). 3. Add an **unaffordable** item ("GTA 8", $2,000). 4. Add a second unaffordable item at a different price ("Test-400", $400). 5. Compare the projections. |
| **Expected result** | An affordable item shows "Ready to buy" (no projection). An unaffordable item shows a **future** Buy Day date, and the date **scales with price** (a pricier item is further out). |
| **Actual result** | $120 item → "Ready to buy 🎉" (no date). $2,000 item → **Buy Day ~ Jan 6 · 46d**. $400 item → **Buy Day ~ Nov 26** (5 days). Higher price → later date, confirming the projection scales with price. |
| **Pass/Fail** | ✅ **PASS** |

---

## Defect found during MT-02

**Wishlist affordability does not subtract higher-priority items already claiming
pot funds.**

- **Observed:** three items — Mechanical keyboard ($110), Running shoes ($95),
  GTA 7 ($120) — were **all** marked "Ready to buy 🎉" at the same time.
- **Problem:** their total is **$325**, but the Patience Pot is only ~**$268**.
  You cannot actually afford all three, yet the app says you can.
- **Cause:** each wishlist item's affordability is evaluated **independently
  against the full pot balance**. The list has no running subtraction — buying
  (or reserving for) a higher item does not reduce the pot available to the items
  below it.
- **Impact:** "Ready to buy" can be misleading on a multi-item wishlist, which
  undercuts the core "patience" promise of the app.
- **Suggested fix (future work):** sort the wishlist by priority and walk it top
  to bottom, subtracting each item's price from the running pot balance, so an
  item only shows "Ready to buy" if funds remain after the items above it — and
  otherwise gets a Buy Day projected from when the pot will have refilled enough.
