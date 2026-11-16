-- seed.sql — sample data for the demo user (this is DATA, not schema).
--
-- Prerequisite: create an auth user with email 'demo@patiencents.test' in the
-- dashboard (Authentication > Users > Add user, with "Auto Confirm User" on).
-- The signup trigger from 0001 creates their empty profiles row; this script
-- fills it with budgeting facts and sample transactions/pot/wishlist rows.
--
-- Safe to re-run: it deletes this user's existing sample rows first.
-- Runs in the SQL Editor as a privileged role, so it bypasses RLS.

do $$
declare
  uid uuid;
begin
  -- Find the demo user's id by email.
  select id into uid from auth.users where email = 'demo@patiencents.test';
  if uid is null then
    raise exception
      'Create the auth user demo@patiencents.test first (Authentication > Add user).';
  end if;

  -- Fill in the profile's budgeting facts.
  update public.profiles
     set display_name   = 'Demo',
         monthly_income = 3200.00,
         next_payday    = (date_trunc('month', now()) + interval '1 month')::date
   where id = uid;

  -- Clear any previous sample rows for this user (makes re-running safe).
  delete from public.transactions   where user_id = uid;
  delete from public.pot_entries     where user_id = uid;
  delete from public.wishlist_items  where user_id = uid;

  -- Income + spending across the three buckets, dated this month.
  -- (Income rows carry a placeholder bucket; app logic keys off is_income.)
  insert into public.transactions (user_id, occurred_on, description, amount, bucket, is_income) values
    (uid, date_trunc('month', now())::date,     'Paycheck',    3200.00, 'bills',      true),
    (uid, date_trunc('month', now())::date + 1, 'Rent',        1200.00, 'bills',      false),
    (uid, date_trunc('month', now())::date + 2, 'Phone bill',    60.00, 'bills',      false),
    (uid, date_trunc('month', now())::date + 2, 'Internet',      70.00, 'bills',      false),
    (uid, date_trunc('month', now())::date + 3, 'Groceries',    140.00, 'essentials', false),
    (uid, date_trunc('month', now())::date + 7, 'Groceries',    120.00, 'essentials', false),
    (uid, date_trunc('month', now())::date + 5, 'Gas',           45.00, 'essentials', false),
    (uid, date_trunc('month', now())::date + 6, 'Coffee',         5.50, 'usuals',     false),
    (uid, date_trunc('month', now())::date + 8, 'Takeout',       22.00, 'usuals',     false),
    (uid, date_trunc('month', now())::date + 9, 'Streaming',     15.00, 'usuals',     false);

  -- Two still-clearing (pending) charges dated today, to exercise the forecast
  -- path from ADR-0008. They are NOT yet in the confirmed pot; today's pot
  -- contribution stays provisional until the later of these settles.
  insert into public.transactions
    (user_id, occurred_on, description, amount, bucket, is_income, status, settles_on) values
    (uid, now()::date, 'Pharmacy', 18.00, 'essentials', false, 'pending', now()::date + 2),
    (uid, now()::date, 'Lunch',    14.00, 'usuals',     false, 'pending', now()::date + 3);

  -- A couple of Patience Pot additions (restraint saved).
  insert into public.pot_entries (user_id, amount) values
    (uid, 12.00),
    (uid,  8.50);

  -- Wishlist items to compute Buy Days against.
  insert into public.wishlist_items (user_id, name, price, url) values
    (uid, 'Mechanical keyboard', 110.00, null),
    (uid, 'Running shoes',        95.00, null);
end $$;
