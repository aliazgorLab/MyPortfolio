-- ==============================================================================
-- 06_submissions_content.sql
-- "The Submission" portfolio: case-study fields on the existing projects table.
--
-- Reuses what 01/05 already provide:
--   * projects RLS: anon reads only status = 'published'; writes need is_admin().
--   * Grants are table-level, so the new columns inherit them.
--   * Screenshots use the existing gallery_images JSONB ({url, caption, alt_text,
--     display_order}) and the existing portfolio-media bucket (projects/ folder).
--   * Profile lives in site_settings (key 'profile'); experience and skills keep
--     using public.experiences / skill_categories / skills.
--
-- content/projects.js field  →  projects column
--   slug → slug              no → number            title → title
--   oneLiner → one_liner     role → role            stack[] → tech
--   year → year              liveUrl → live_url     githubUrl → github_url
--   status → status_label    confidential → is_confidential
--   images[] → gallery_images                       sort_order → display_order
--   published → status ('published' | 'draft')
--   problem, goal, process[], solution, results[], learned → same names
--
-- Run after 01–05. Idempotent. Rollback at the bottom of this file.
-- ==============================================================================

BEGIN;

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS is_submission   BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS one_liner       TEXT,
  ADD COLUMN IF NOT EXISTS role            TEXT,
  ADD COLUMN IF NOT EXISTS status_label    TEXT,
  ADD COLUMN IF NOT EXISTS is_confidential BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS problem         TEXT,
  ADD COLUMN IF NOT EXISTS goal            TEXT,
  ADD COLUMN IF NOT EXISTS process         JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS solution        TEXT,
  ADD COLUMN IF NOT EXISTS results         JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS learned         TEXT;

-- Submissions may not have a year yet, and don't belong to a universe category.
ALTER TABLE public.projects ALTER COLUMN year DROP NOT NULL;
ALTER TABLE public.projects ALTER COLUMN category SET DEFAULT 'Submission';

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_projects_process_array') THEN
    ALTER TABLE public.projects ADD CONSTRAINT chk_projects_process_array
      CHECK (jsonb_typeof(process) = 'array');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_projects_results_array') THEN
    ALTER TABLE public.projects ADD CONSTRAINT chk_projects_results_array
      CHECK (jsonb_typeof(results) = 'array');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_projects_gallery_array') THEN
    ALTER TABLE public.projects ADD CONSTRAINT chk_projects_gallery_array
      CHECK (jsonb_typeof(gallery_images) = 'array');
  END IF;
END $$;

-- The public site's one query: published submissions in file order.
CREATE INDEX IF NOT EXISTS idx_projects_submissions
  ON public.projects (display_order)
  WHERE is_submission AND status = 'published';

-- RLS is unchanged and already enabled (01): restate it so this file is safe on its own.
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

COMMIT;

-- ------------------------------------------------------------------------------
-- ROLLBACK (run manually if needed):
-- BEGIN;
-- DROP INDEX IF EXISTS public.idx_projects_submissions;
-- ALTER TABLE public.projects
--   DROP CONSTRAINT IF EXISTS chk_projects_process_array,
--   DROP CONSTRAINT IF EXISTS chk_projects_results_array,
--   DROP CONSTRAINT IF EXISTS chk_projects_gallery_array,
--   DROP COLUMN IF EXISTS is_submission, DROP COLUMN IF EXISTS one_liner,
--   DROP COLUMN IF EXISTS role, DROP COLUMN IF EXISTS status_label,
--   DROP COLUMN IF EXISTS is_confidential, DROP COLUMN IF EXISTS problem,
--   DROP COLUMN IF EXISTS goal, DROP COLUMN IF EXISTS process,
--   DROP COLUMN IF EXISTS solution, DROP COLUMN IF EXISTS results,
--   DROP COLUMN IF EXISTS learned;
-- ALTER TABLE public.projects ALTER COLUMN category DROP DEFAULT;
-- -- (year NOT NULL can only be restored once every row has a year.)
-- COMMIT;
