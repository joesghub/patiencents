-- 0003_seed_new_users.sql
-- Give every NEW account starter spending + a wishlist so the app is populated on
-- first open. Income is still set by onboarding (we don't seed it here), so each
-- user personalizes their own budget. Extends the signup trigger from 0001.

-- Reusable per-user seeder (runs privileged, so it writes any user's rows).
create or replace function public.seed_starter_data(uid uuid)
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  -- A spread of spending across the current month, plus two still-clearing charges.
  insert into public.transactions
    (user_id, occurred_on, description, amount, bucket, is_income, status, settles_on) values
    (uid, date_trunc('month', now())::date + 1, 'Rent',       1200.00, 'bills',      false, 'confirmed', null),
    (uid, date_trunc('month', now())::date + 2, 'Phone bill',   60.00, 'bills',      false, 'confirmed', null),
    (uid, date_trunc('month', now())::date + 3, 'Groceries',   140.00, 'essentials', false, 'confirmed', null),
    (uid, date_trunc('month', now())::date + 5, 'Gas',          45.00, 'essentials', false, 'confirmed', null),
    (uid, date_trunc('month', now())::date + 6, 'Coffee',        5.50, 'usuals',     false, 'confirmed', null),
    (uid, now()::date,                          'Pharmacy',     18.00, 'essentials', false, 'pending',    now()::date + 2),
    (uid, now()::date,                          'Lunch',        14.00, 'usuals',     false, 'pending',    now()::date + 3);

  insert into public.wishlist_items (user_id, name, price) values
    (uid, 'Mechanical keyboard', 110.00),
    (uid, 'Running shoes',        95.00);
end;
$$;

-- Re-point the signup trigger: create the profile, THEN seed starter data.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data ->> 'display_name');
  perform public.seed_starter_data(new.id);
  return new;
end;
$$;
