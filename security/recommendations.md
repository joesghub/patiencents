# Patiencents — PenTest Recommendations & BDD Scenarios

Each recommendation maps to a finding in **pentest-findings.md** and carries a
**BDD (Behaviour-Driven Development) scenario** — a Given/When/Then that makes the
fix testable and guards against regression. Ordered by priority.

---

## R-01 — Revoke public EXECUTE on `seed_starter_data` (fixes PT-01) — 🔴 High

**Action:** Add a migration that strips the default public EXECUTE grant so the
function is callable only by its owner (the signup trigger), which still works
because `handle_new_user` runs as the function owner.

```sql
-- supabase/migrations/0004_lock_down_seed_function.sql
revoke execute on function public.seed_starter_data(uuid) from public, anon, authenticated;
```

Apply via the Supabase dashboard SQL Editor (per ADR-0006). Optionally also add an
in-function guard: `if uid <> auth.uid() then raise exception 'not allowed'; end if;`
— but the REVOKE is the primary control.

**BDD scenario:**
```gherkin
Scenario: A user cannot seed another user's account
  Given I am authenticated as user A
  And user B has a separate account
  When I call rpc('seed_starter_data', { uid: <user B's id> })
  Then the call is rejected with a permissions error
  And no new rows appear in user B's transactions or wishlist
```

---

## R-02 — Add security headers to the web deployment (fixes PT-02) — 🟠 Medium

**Action:** Add a `headers` block to `apps/mobile/vercel.json`:

```json
{
  "framework": null,
  "buildCommand": "npx expo export -p web",
  "outputDirectory": "dist",
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "Content-Security-Policy", "value": "default-src 'self'; connect-src 'self' https://*.supabase.co; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'" },
        { "key": "X-Frame-Options", "value": "DENY" },
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        { "key": "Strict-Transport-Security", "value": "max-age=63072000; includeSubDomains; preload" }
      ]
    }
  ]
}
```

> ⚠️ The CSP must be validated against the running app — Expo web may need
> `'unsafe-inline'`/`'unsafe-eval'` adjustments. Tighten iteratively using the
> browser console's CSP violation reports.

**BDD scenario:**
```gherkin
Scenario: The deployed app sends hardening headers
  Given the app is deployed to Vercel
  When I request any page over HTTPS
  Then the response includes a Content-Security-Policy with frame-ancestors 'none'
  And it includes X-Frame-Options: DENY
  And it includes Strict-Transport-Security
```

---

## R-03 — Bound money inputs (fixes PT-03) — 🟡 Low–Med · ✅ Applied 2026-11-30 (migration 0005)

**Action:** Add an upper bound client-side in each write path and a DB `CHECK`.

```ts
const MAX_AMOUNT = 1_000_000;
if (!val || isNaN(n) || n <= 0 || n > MAX_AMOUNT) { setError('Enter an amount between 0 and 1,000,000'); return; }
```
```sql
alter table public.transactions   add constraint amount_range check (amount > 0 and amount <= 1000000);
alter table public.wishlist_items add constraint price_range  check (price  > 0 and price  <= 1000000);
alter table public.profiles       add constraint income_range check (monthly_income >= 0 and monthly_income <= 1000000);
```

**BDD scenario:**
```gherkin
Scenario: An out-of-range amount is rejected
  Given I am on the Add Transaction form
  When I enter an amount of 5000000000
  Then the transaction is not saved
  And I see a validation message about the allowed range
```

---

## R-04 — Cap free-text length (fixes PT-04) — 🟡 Low–Med · ✅ Applied 2026-11-30 (migration 0005)

**Action:** Cap client-side and mirror in the DB.

```ts
const MAX_LEN = 200;
if (!value.trim() || value.length > MAX_LEN) { setError(`Keep it under ${MAX_LEN} characters`); return; }
```
```sql
alter table public.transactions   add constraint description_len check (char_length(description) <= 200);
alter table public.wishlist_items add constraint name_len        check (char_length(name) <= 200);
```

**BDD scenario:**
```gherkin
Scenario: An over-long description is rejected
  Given I am on the Add Transaction form
  When I enter a description of 5000 characters
  Then the transaction is not saved
  And I see a validation message about the length limit
```

---

## R-05 — Gitignore `eas.json` (fixes PT-05) — 🟡 Low

**Action:** Add to `apps/mobile/.gitignore`:
```
eas.json
```
Keep EAS tokens and keystore credentials out of the file entirely — use
`eas secret` / EAS-managed credentials. If a non-secret `eas.json` must be shared,
commit a checked `eas.json.example` instead.

**BDD scenario:**
```gherkin
Scenario: eas.json cannot be accidentally committed
  Given eas.json exists in apps/mobile
  When I run git check-ignore apps/mobile/eas.json
  Then git reports the file is ignored
```

---

## R-06 — Generic auth error messages (fixes PT-06) — 🟡 Low

**Action:** Map auth errors to one generic string in the UI.

```ts
if (error) { setError('Invalid email or password.'); return; }
```

**BDD scenario:**
```gherkin
Scenario: Sign-in failures reveal nothing about which field was wrong
  Given an email that is not registered
  When I attempt to sign in
  Then I see "Invalid email or password."
  And the message is identical for a registered email with a wrong password
```

---

## R-07 — Pin CI actions to commit SHAs (fixes PT-07) — 🟡 Low

**Action:** Replace mutable tags with full commit SHAs in `ci.yml`:
```yaml
- uses: actions/checkout@<40-char-sha>      # v4.x.x
- uses: actions/setup-node@<40-char-sha>    # v4.x.x
```
Dependabot can keep the pins current.

**BDD scenario:**
```gherkin
Scenario: CI runs a pinned, immutable version of each action
  Given the CI workflow file
  When I inspect each "uses:" reference
  Then every third-party action is pinned to a 40-character commit SHA
```

---

## R-08 — Dependency advisories (fixes PT-08) — 🟡 Low (deferred)

**Action:** `npm audit fix` for anything non-breaking. The full fix for the
`minimatch` ReDoS requires upgrading `expo` (breaking) — **defer** until an Expo
upgrade is scheduled. No Critical/High, so this is low urgency. Track it.

**BDD scenario:**
```gherkin
Scenario: No high-severity dependency advisories ship
  Given the apps/mobile dependency tree
  When I run npm audit
  Then there are zero Critical and zero High advisories
```

---

## R-09 — Explicit `WITH CHECK` on profiles UPDATE (fixes PT-09) — ⚪ Info

**Action:** For symmetry with the child-table policies:
```sql
alter policy "<profiles update policy name>" on public.profiles
  using (auth.uid() = id) with check (auth.uid() = id);
```

**BDD scenario:**
```gherkin
Scenario: A user cannot update a profile row to another owner
  Given I am authenticated as user A
  When I attempt to update a profiles row where id != my id
  Then the update affects zero rows
```

---

## Summary table

| Fix | Finding | Severity | Effort | Priority |
|---|---|---|---|---|
| R-01 Revoke seed RPC | PT-01 | High | 1 line | **Do first** |
| R-02 Security headers | PT-02 | Medium | Small | High |
| R-03 Bound money | PT-03 | Low–Med | Small | ✅ Done |
| R-04 Cap text length | PT-04 | Low–Med | Small | ✅ Done |
| R-05 Gitignore eas.json | PT-05 | Low | 1 line | Quick win |
| R-06 Generic auth errors | PT-06 | Low | Small | Medium |
| R-07 Pin CI actions | PT-07 | Low | Small | Low |
| R-08 Dependencies | PT-08 | Low | Deferred | Low |
| R-09 Explicit WITH CHECK | PT-09 | Info | 1 line | Low |
