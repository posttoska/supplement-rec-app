-- =====================================================================
-- API-owned tables — adds the 5 tables the backend needs on top of the
-- existing 39 product_* tables. Does not touch any of your existing data.
--
-- Apply against the tealGaiaV3 database via pgAdmin Query Tool.
-- Idempotent: every CREATE uses IF NOT EXISTS, so re-running is a no-op.
--
-- What this adds:
--   1. users                       — local auth (argon2 hash + JWT)
--   2. survey_sessions             — one row per started wizard
--   3. recommendations             — one row per compute() call
--   4. recommendation_products     — ranked top-N per recommendation
--   5. recommendation_exclusions   — exclusion reason counts per recommendation
-- =====================================================================

BEGIN;

-- ---- 1. users ----
CREATE TABLE IF NOT EXISTS public.users (
    user_id text PRIMARY KEY,                                -- "usr_<base32>"
    email text NOT NULL UNIQUE,
    password_hash text NOT NULL,                             -- argon2id
    created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- ---- 2. survey_sessions ----
CREATE TABLE IF NOT EXISTS public.survey_sessions (
    session_id text PRIMARY KEY,                             -- "ssn_<base32>"
    user_id text NULL REFERENCES public.users (user_id) ON DELETE SET NULL,
    step integer NOT NULL DEFAULT 1 CHECK (step BETWEEN 1 AND 4),
    -- Step 1
    persona_type text NULL,
    age_band text NULL,
    guardian_confirm boolean NULL,
    pregnancy_status text NULL,
    pregnancy_stage text NULL,
    -- Step 2
    primary_goal text NULL,
    secondary_goals text[] NOT NULL DEFAULT '{}',
    other_goal_text text NULL,
    -- Step 3
    pregnant_or_nursing boolean NULL,
    medication_classes text[] NOT NULL DEFAULT '{}',
    dietary_preferences text[] NOT NULL DEFAULT '{}',
    -- Step 4
    priority_safety integer NULL CHECK (priority_safety IS NULL OR priority_safety BETWEEN 1 AND 5),
    priority_evidence integer NULL CHECK (priority_evidence IS NULL OR priority_evidence BETWEEN 1 AND 5),
    priority_value integer NULL CHECK (priority_value IS NULL OR priority_value BETWEEN 1 AND 5),
    priority_brand integer NULL CHECK (priority_brand IS NULL OR priority_brand BETWEEN 1 AND 5),
    -- Meta
    entry_point text NULL,
    locale text NULL,
    timezone text NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- ---- 3. recommendations ----
CREATE TABLE IF NOT EXISTS public.recommendations (
    recommendation_id text PRIMARY KEY,                      -- "rec_<base32>"
    session_id text NOT NULL REFERENCES public.survey_sessions (session_id) ON DELETE CASCADE,
    dataset_version integer NOT NULL REFERENCES public.dataset_versions (dataset_version),
    eligible_products_count integer NOT NULL,
    excluded_products_count integer NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- ---- 4. recommendation_products ----
CREATE TABLE IF NOT EXISTS public.recommendation_products (
    recommendation_id text NOT NULL REFERENCES public.recommendations (recommendation_id) ON DELETE CASCADE,
    rank integer NOT NULL,
    product_id integer NOT NULL REFERENCES public.products (product_id),
    final_rank_score double precision NOT NULL,
    fit_for_primary_goal boolean NOT NULL DEFAULT false,
    fit_reasons jsonb NOT NULL DEFAULT '[]'::jsonb,
    safety_summary jsonb NOT NULL DEFAULT '[]'::jsonb,
    evidence_summary jsonb NOT NULL DEFAULT '[]'::jsonb,
    value_summary jsonb NOT NULL DEFAULT '[]'::jsonb,
    tradeoffs jsonb NOT NULL DEFAULT '[]'::jsonb,
    PRIMARY KEY (recommendation_id, rank)
);

-- ---- 5. recommendation_exclusions ----
CREATE TABLE IF NOT EXISTS public.recommendation_exclusions (
    recommendation_id text NOT NULL REFERENCES public.recommendations (recommendation_id) ON DELETE CASCADE,
    reason_code text NOT NULL,
    count integer NOT NULL,
    PRIMARY KEY (recommendation_id, reason_code)
);

-- ---- indexes ----
CREATE INDEX IF NOT EXISTS idx_survey_sessions_user      ON public.survey_sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_recommendations_session   ON public.recommendations (session_id);
CREATE INDEX IF NOT EXISTS idx_recommendation_products_rec ON public.recommendation_products (recommendation_id);

COMMIT;

-- =====================================================================
-- Verify after running:
--   SELECT table_name FROM information_schema.tables
--   WHERE table_schema = 'public'
--     AND table_name IN ('users','survey_sessions','recommendations',
--                        'recommendation_products','recommendation_exclusions')
--   ORDER BY table_name;
-- Expect 5 rows.
-- =====================================================================
