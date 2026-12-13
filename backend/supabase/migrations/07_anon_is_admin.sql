-- ==============================================================================
-- 07_anon_is_admin.sql
-- Fix: public (anon) reads failed with "permission denied for function is_admin".
--
-- The SELECT policies in 01 are `status = 'published' OR public.is_admin()`, and
-- 01 only granted EXECUTE on is_admin() to `authenticated`. Postgres checks that
-- privilege when the policy is evaluated, so anon visitors got an error instead
-- of just the published rows.
--
-- is_admin() is safe for anon: it reads auth.uid(), which is NULL for anon, so it
-- returns false. Policies still limit anon to published/public rows, and anon still
-- has no INSERT/UPDATE/DELETE grants.
-- ==============================================================================

GRANT EXECUTE ON FUNCTION public.is_admin() TO anon;

-- Rollback: REVOKE EXECUTE ON FUNCTION public.is_admin() FROM anon;
