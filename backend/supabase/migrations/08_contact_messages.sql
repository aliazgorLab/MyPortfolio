-- ==============================================================================
-- 08_contact_messages.sql
-- Messages from the public "Submission slip" (#submit).
--
-- Write path: ONLY the server route app/api/contact/route.js, using the service
-- role key (which bypasses RLS). There is deliberately no INSERT grant or policy
-- for anon or authenticated, so the public anon key cannot write here.
-- Read path: admins (is_admin()) can read, mark read, and delete.
--
-- ip_hash is an HMAC of the sender's IP (never the raw IP), used only for the
-- route's rate limit (3 messages per IP per 10 minutes).
--
-- Run after 01–07. Idempotent. Rollback at the bottom of this file.
-- ==============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  email TEXT NOT NULL CHECK (char_length(email) BETWEEN 3 AND 254),
  subject TEXT NOT NULL CHECK (subject IN ('Freelance project', 'Job opportunity', 'Collaboration', 'Just saying hi')),
  message TEXT NOT NULL CHECK (char_length(message) BETWEEN 10 AND 4000),
  read BOOLEAN NOT NULL DEFAULT false,
  ip_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contact_messages_created ON public.contact_messages (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_messages_rate ON public.contact_messages (ip_hash, created_at DESC);

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "contact_messages_admin_select" ON public.contact_messages;
DROP POLICY IF EXISTS "contact_messages_admin_update" ON public.contact_messages;
DROP POLICY IF EXISTS "contact_messages_admin_delete" ON public.contact_messages;

CREATE POLICY "contact_messages_admin_select" ON public.contact_messages
  FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "contact_messages_admin_update" ON public.contact_messages
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "contact_messages_admin_delete" ON public.contact_messages
  FOR DELETE TO authenticated USING (public.is_admin());

-- No anon access at all; admins may only flip `read` (not rewrite a sender's message).
REVOKE ALL ON TABLE public.contact_messages FROM anon, authenticated;
GRANT SELECT, DELETE ON TABLE public.contact_messages TO authenticated;
GRANT UPDATE (read) ON TABLE public.contact_messages TO authenticated;
GRANT ALL ON TABLE public.contact_messages TO service_role;

COMMIT;

-- ------------------------------------------------------------------------------
-- ROLLBACK (run manually if needed):
-- BEGIN;
-- DROP TABLE IF EXISTS public.contact_messages;
-- COMMIT;
