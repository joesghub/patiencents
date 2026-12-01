-- 0004_lock_down_seed_function.sql
-- Security fix for PenTest finding PT-01 (OWASP A01: Broken Access Control).
--
-- `public.seed_starter_data(uuid)` (added in 0003) is SECURITY DEFINER and lives
-- in the `public` schema, so PostgREST exposes it as an RPC callable by `anon`
-- and `authenticated` by DEFAULT. Because it is SECURITY DEFINER it bypasses RLS,
-- and it takes an arbitrary `uid` — so any caller could seed rows into ANY user's
-- account: supabase.rpc('seed_starter_data', { uid: '<someone-else>' }).
--
-- Fix: remove the default public EXECUTE grant. The signup trigger still works,
-- because handle_new_user() is itself SECURITY DEFINER and runs as the function
-- OWNER (which keeps its own EXECUTE) — the revoke only affects outside callers.

revoke execute on function public.seed_starter_data(uuid) from public, anon, authenticated;

-- Verification (run in the SQL Editor after applying — both should return false):
--   select has_function_privilege('anon',          'public.seed_starter_data(uuid)', 'execute') as anon_can,
--          has_function_privilege('authenticated',  'public.seed_starter_data(uuid)', 'execute') as auth_can;
