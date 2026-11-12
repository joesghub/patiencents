-- 0001_init_schema.sql
-- Patiencents demo-core schema (structure only; sample rows live in seed.sql).
-- Creates: bucket enum + 4 tables (profiles, transactions, pot_entries,
-- wishlist_items), row-level security, access policies, and a trigger that
-- auto-creates a profile when a user signs up.

-- 1. The three spending buckets, as a fixed list of allowed values.
create type bucket as enum ('bills', 'essentials', 'usuals');

-- 2. profiles — one row per signed-up user. id matches the Supabase auth user.
create table profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  display_name   text,
  monthly_income numeric(12,2) not null default 0,
  next_payday    date,
  created_at     timestamptz not null default now()
);

-- 3. transactions — seeded spending/income, each sorted into a bucket.
create table transactions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references profiles (id) on delete cascade,
  occurred_on date not null,
  description text not null,
  amount      numeric(12,2) not null,
  bucket      bucket not null,
  is_income   boolean not null default false,
  created_at  timestamptz not null default now()
);

-- 4. pot_entries — the Patience Pot ledger. Pot balance = sum(amount).
create table pot_entries (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references profiles (id) on delete cascade,
  amount     numeric(12,2) not null,
  created_at timestamptz not null default now()
);

-- 5. wishlist_items — things the user is saving toward.
create table wishlist_items (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references profiles (id) on delete cascade,
  name       text not null,
  price      numeric(12,2) not null,
  url        text,
  created_at timestamptz not null default now()
);

-- Speed up "find my rows" lookups on the foreign keys.
create index on transactions (user_id);
create index on pot_entries (user_id);
create index on wishlist_items (user_id);

-- Turn on row-level security: every table now denies access until a policy allows it.
alter table profiles       enable row level security;
alter table transactions   enable row level security;
alter table pot_entries    enable row level security;
alter table wishlist_items enable row level security;

-- Policies — a user may only touch their own rows.
-- profiles: the row whose id equals the logged-in user's id.
create policy "profiles are viewable by owner"
  on profiles for select using (auth.uid() = id);
create policy "profiles are insertable by owner"
  on profiles for insert with check (auth.uid() = id);
create policy "profiles are updatable by owner"
  on profiles for update using (auth.uid() = id);

-- child tables: rows whose user_id equals the logged-in user's id.
create policy "own transactions"
  on transactions for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own pot entries"
  on pot_entries for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own wishlist items"
  on wishlist_items for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- When a new auth user is created, automatically make their profile row.
create function handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data ->> 'display_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();
