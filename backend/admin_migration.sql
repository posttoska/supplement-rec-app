-- =====================================================================
-- Admin role migration: extends the existing public.users table with
-- two new columns so the admin panel (SA1 / SA2 / SA3 per the PPS) can
-- distinguish admins from regular users and let admins deactivate
-- accounts.
--
-- Apply against the tealGaiaV3 database via pgAdmin Query Tool.
-- Idempotent — every change uses IF NOT EXISTS so re-running is safe.
-- =====================================================================

BEGIN;

ALTER TABLE public.users
    ADD COLUMN IF NOT EXISTS is_admin  boolean NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

-- Speeds up the admin users list (filter by is_active or sort by created_at).
CREATE INDEX IF NOT EXISTS idx_users_is_admin  ON public.users (is_admin) WHERE is_admin = true;
CREATE INDEX IF NOT EXISTS idx_users_is_active ON public.users (is_active);

COMMIT;

-- =====================================================================
-- After applying the migration above:
--   1. Sign up an account through the app normally (POST /v1/auth/signup
--      or the /auth/signup UI). Use the email you want to be an admin.
--   2. Uncomment ONE of the promote statements below, paste your real
--      email, and run it. That account is now an admin.
--
--   UPDATE public.users SET is_admin = true WHERE email = 'admin@example.com';
--
--   To deactivate an account manually (the admin UI does this too):
--   UPDATE public.users SET is_active = false WHERE email = 'someone@example.com';
-- =====================================================================
