-- 0005_input_bounds.sql
-- Security fix for PenTest findings PT-03 and PT-04 (OWASP A04: Insecure Design).
--
-- The client now bounds money and text input (lib/limits.ts), but the client can be
-- bypassed: a request sent straight to the PostgREST API with the public anon key never
-- runs that code. These CHECK constraints make the DATABASE itself refuse out-of-range
-- values, so the guarantee holds no matter who is calling. The limits must match
-- lib/limits.ts (MAX_AMOUNT = 1,000,000, MAX_TEXT_LEN = 200).
--
-- Note: pot_entries is intentionally left unconstrained — its ledger may hold negative
-- amounts (withdrawals), so a "> 0" rule would be wrong there.

-- PT-03 — money fields: positive and at most 1,000,000.
alter table public.transactions
  add constraint amount_range check (amount > 0 and amount <= 1000000);

alter table public.wishlist_items
  add constraint price_range check (price > 0 and price <= 1000000);

-- income can legitimately be 0 (unset), so the floor is >= 0, not > 0.
alter table public.profiles
  add constraint income_range check (monthly_income >= 0 and monthly_income <= 1000000);

-- PT-04 — free-text fields: at most 200 characters.
alter table public.transactions
  add constraint description_len check (char_length(description) <= 200);

alter table public.wishlist_items
  add constraint name_len check (char_length(name) <= 200);

-- Verification (run in the SQL Editor after applying — expects a permissions-style
-- error "violates check constraint", proving the DB now rejects the bad write):
--   insert into public.transactions
--     (user_id, occurred_on, description, amount, bucket, is_income, status)
--   values (auth.uid(), now()::date, 'overflow test', 9999999999, 'usuals', false, 'confirmed');
-- Expected: ERROR ... new row ... violates check constraint "amount_range".
