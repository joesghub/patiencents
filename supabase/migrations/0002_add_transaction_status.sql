-- 0002_add_transaction_status.sql
-- Adds settlement state to transactions, per ADR-0008.
-- Real card transactions clear in ~2-3 days: they are 'pending' until they
-- settle, then 'confirmed'. The Patience Pot counts only fully-settled days;
-- pending rows appear as the itemized "incoming" forecast.
--
-- Two columns, answering two questions:
--   status     — is this transaction final yet?   ('pending' | 'confirmed')
--   settles_on — WHEN will a pending row be final? (drives "lands on <date>")

-- 1. The two settlement states, as a fixed list of allowed values.
create type txn_status as enum ('pending', 'confirmed');

-- 2. status: default 'confirmed' so every existing row (historical, already
--    cleared) is backfilled as settled. New pending rows set it explicitly.
alter table transactions
  add column status txn_status not null default 'confirmed';

-- 3. settles_on: the date a pending row is expected to confirm. Null for rows
--    that are already confirmed (they need no forecast).
alter table transactions
  add column settles_on date;
