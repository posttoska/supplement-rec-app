-- =====================================================================
-- supplement_rec — seed data
-- ~10 sample products with brand, _dl scores, goals, and a handful of
-- restriction/dietary/med-interaction rows so the recommendation engine
-- has something to rank against from day one.
--
-- Apply via pgAdmin Query Tool AFTER init.sql.
-- Safe to re-run: every INSERT uses ON CONFLICT DO NOTHING.
-- =====================================================================

BEGIN;

-- ---- dataset_versions ----
INSERT INTO public.dataset_versions (dataset_version, notes)
VALUES (1, 'seed dataset')
ON CONFLICT (dataset_version) DO NOTHING;

-- ---- brands ----
INSERT INTO public.product_brand (brand_id, brand_name, website, brand_score_0_100, headquarters, year_founded)
VALUES
    (1, 'Pure Encapsulations', 'https://www.pureencapsulations.com', 88, 'Sudbury, MA', 1991),
    (2, 'NOW Foods', 'https://www.nowfoods.com', 75, 'Bloomingdale, IL', 1968),
    (3, 'Thorne', 'https://www.thorne.com', 90, 'Summerville, SC', 1984),
    (4, 'Nordic Naturals', 'https://www.nordicnaturals.com', 87, 'Watsonville, CA', 1995),
    (5, 'Garden of Life', 'https://www.gardenoflife.com', 78, 'Palm Beach Gardens, FL', 2000),
    (6, 'Optimum Nutrition', 'https://www.optimumnutrition.com', 72, 'Downers Grove, IL', 1986),
    (7, 'Life Extension', 'https://www.lifeextension.com', 80, 'Fort Lauderdale, FL', 1980),
    (8, 'Doctor''s Best', 'https://www.drbvitamins.com', 76, 'San Clemente, CA', 1990),
    (9, 'Goli Nutrition', 'https://goli.com', 65, 'Los Angeles, CA', 2017),
    (10, 'Host Defense', 'https://hostdefense.com', 74, 'Olympia, WA', 1980)
ON CONFLICT (brand_id) DO NOTHING;

-- ---- products ----
INSERT INTO public.products (product_id, brand_id, product_name, product_url, category_primary_flag, category_sub_flag, form_flag, min_age_years, max_age_years)
VALUES
    (1, 1, 'Magnesium Glycinate 120mg',     'https://www.pureencapsulations.com/products/magnesium-glycinate-120mg', 'minerals',  'magnesium',  'capsules', 18, NULL),
    (2, 2, 'Melatonin 3mg',                  'https://www.nowfoods.com/products/melatonin-3mg',                       'sleep_aids','melatonin',  'tablets',  18, NULL),
    (3, 3, 'Vitamin D3 5000 IU',             'https://www.thorne.com/products/dp/vitamin-d3-5000-iu',                 'vitamins',  'vitamin_d',  'capsules', 18, NULL),
    (4, 4, 'Ultimate Omega 1280mg',          'https://www.nordicnaturals.com/products/ultimate-omega',                'omega_3',   'fish_oil',   'capsules', 18, NULL),
    (5, 5, 'Raw Probiotics Ultimate 100B',   'https://www.gardenoflife.com/products/raw-probiotics-ultimate',         'probiotics','multi_strain','capsules',18, NULL),
    (6, 6, 'Gold Standard 100% Whey',        'https://www.optimumnutrition.com/products/gold-standard-100-whey',      'protein',   'whey',       'powder',   18, NULL),
    (7, 7, 'Curcumin Elite 500mg',           'https://www.lifeextension.com/products/curcumin-elite-500mg',           'herbs',     'turmeric',   'capsules', 18, NULL),
    (8, 8, 'High Absorption CoQ10 100mg',    'https://www.drbvitamins.com/products/coq10-100mg',                      'minerals',  'coq10',      'capsules', 18, NULL),
    (9, 9, 'Ashwagandha Gummies',            'https://goli.com/products/ashwagandha-gummies',                         'herbs',     'ashwagandha','gummy',    18, NULL),
    (10,10, 'Lion''s Mane Capsules',         'https://hostdefense.com/products/lions-mane-capsules',                  'mushrooms', 'lions_mane', 'capsules', 18, NULL)
ON CONFLICT (product_id) DO NOTHING;

-- ---- _dl aggregate scores (the ranking inputs) ----
INSERT INTO public.product_estimation_dl (product_id, dataset_version, rating_score, safety_score, evidence_score, value_score, trust_score, clinical_score, cirtificate_score, anecdotal_score, estimate_version, estimate_computed_at)
VALUES
    (1,  1, 85, 90, 80, 70, 84, 75, 80, 85, 'seed', now()),
    (2,  1, 75, 80, 65, 85, 70, 60, 60, 80, 'seed', now()),
    (3,  1, 82, 85, 90, 75, 88, 92, 85, 80, 'seed', now()),
    (4,  1, 88, 88, 92, 68, 92, 95, 90, 85, 'seed', now()),
    (5,  1, 80, 82, 72, 60, 78, 70, 70, 78, 'seed', now()),
    (6,  1, 78, 80, 70, 75, 70, 68, 70, 75, 'seed', now()),
    (7,  1, 80, 82, 78, 70, 80, 80, 72, 78, 'seed', now()),
    (8,  1, 80, 85, 80, 72, 82, 82, 78, 75, 'seed', now()),
    (9,  1, 82, 78, 60, 80, 68, 50, 55, 80, 'seed', now()),
    (10, 1, 78, 80, 65, 70, 75, 65, 65, 72, 'seed', now())
ON CONFLICT (product_id) DO NOTHING;

-- ---- product_goals (which goals each product supports) ----
INSERT INTO public.product_goals (product_goal_id, product_id, dataset_version, goal_flag, is_primary_goal, goal_confidence_0_100)
VALUES
    -- Magnesium Glycinate → sleep (primary), energy
    (1,  1, 1, 'sleep',           true,  85),
    (2,  1, 1, 'energy',          false, 70),
    -- Melatonin → sleep (primary)
    (3,  2, 1, 'sleep',           true,  90),
    -- Vitamin D3 → bone (primary), immune
    (4,  3, 1, 'bone',            true,  92),
    (5,  3, 1, 'immune',          false, 80),
    -- Omega-3 → heart (primary), mental_clarity
    (6,  4, 1, 'heart',           true,  95),
    (7,  4, 1, 'mental_clarity',  false, 80),
    -- Probiotic → digestive (primary), immune
    (8,  5, 1, 'digestive',       true,  88),
    (9,  5, 1, 'immune',          false, 70),
    -- Whey → energy (primary)
    (10, 6, 1, 'energy',          true,  75),
    -- Curcumin → joint (primary)
    (11, 7, 1, 'joint',           true,  85),
    -- CoQ10 → heart (primary), energy
    (12, 8, 1, 'heart',           true,  85),
    (13, 8, 1, 'energy',          false, 70),
    -- Ashwagandha → sleep, energy
    (14, 9, 1, 'sleep',           true,  72),
    (15, 9, 1, 'energy',          false, 65),
    -- Lion's Mane → mental_clarity (primary)
    (16,10, 1, 'mental_clarity',  true,  78)
ON CONFLICT (product_goal_id) DO NOTHING;

-- ---- restrictions (drive the eligibility filter) ----

-- Melatonin: restricted for children
INSERT INTO public.product_population_restrictions (population_restriction_id, product_id, dataset_version, population_flag, population_status_flag, population_restriction_text)
VALUES
    (1, 2, 1, 'child',    'restricted', 'Consult pediatrician for users under 18.'),
    (2, 9, 1, 'pregnant', 'restricted', 'Ashwagandha not recommended during pregnancy.'),
    (3, 9, 1, 'nursing',  'restricted', 'Insufficient safety data while nursing.')
ON CONFLICT (population_restriction_id) DO NOTHING;

-- Omega-3 + Curcumin: interact with blood thinners
-- CoQ10: interacts with blood pressure meds
INSERT INTO public.product_med_interactions (med_interaction_id, product_id, dataset_version, med_interaction_flag, med_interaction_text)
VALUES
    (1, 4, 1, 'blood_thinners',      'May increase bleeding risk with anticoagulants.'),
    (2, 7, 1, 'blood_thinners',      'Curcumin can potentiate blood thinners.'),
    (3, 8, 1, 'blood_pressure_meds', 'CoQ10 can lower blood pressure further.')
ON CONFLICT (med_interaction_id) DO NOTHING;

-- Dietary flags
-- Whey is NOT vegan and NOT dairy-free; mark explicitly restricted so the eligibility filter excludes it
-- Everything else marked 'allowed' for vegan and gluten_free where applicable
INSERT INTO public.product_dietary_flags (dietary_flag_id, product_id, dataset_version, dietary_flag, dietary_status_flag)
VALUES
    (1,  1, 1, 'vegan',       'allowed'),
    (2,  1, 1, 'gluten_free', 'allowed'),
    (3,  2, 1, 'vegan',       'allowed'),
    (4,  3, 1, 'vegan',       'allowed'),
    (5,  3, 1, 'gluten_free', 'allowed'),
    (6,  4, 1, 'vegan',       'restricted'),
    (7,  4, 1, 'gluten_free', 'allowed'),
    (8,  5, 1, 'vegan',       'allowed'),
    (9,  5, 1, 'gluten_free', 'allowed'),
    (10, 6, 1, 'vegan',       'restricted'),
    (11, 6, 1, 'dairy_free',  'restricted'),
    (12, 7, 1, 'vegan',       'allowed'),
    (13, 7, 1, 'gluten_free', 'allowed'),
    (14, 8, 1, 'vegan',       'allowed'),
    (15, 8, 1, 'gluten_free', 'allowed'),
    (16, 9, 1, 'vegan',       'allowed'),
    (17, 9, 1, 'gluten_free', 'allowed'),
    (18,10, 1, 'vegan',       'allowed'),
    (19,10, 1, 'gluten_free', 'allowed')
ON CONFLICT (dietary_flag_id) DO NOTHING;

-- ---- pricing (so the catalog has $$ to show) ----
INSERT INTO public.product_pricing (pricing_id, product_id, dataset_version, price_amount, currency, price_unit_flag, price_per_serving)
VALUES
    (1, 1, 1, 24.50, 'USD', 'bottle', 41),
    (2, 2, 1,  9.99, 'USD', 'bottle', 10),
    (3, 3, 1, 27.00, 'USD', 'bottle', 30),
    (4, 4, 1, 36.95, 'USD', 'bottle', 62),
    (5, 5, 1, 49.99, 'USD', 'bottle', 83),
    (6, 6, 1, 64.99, 'USD', 'tub',    66),
    (7, 7, 1, 28.00, 'USD', 'bottle', 47),
    (8, 8, 1, 19.99, 'USD', 'bottle', 33),
    (9, 9, 1, 18.99, 'USD', 'bottle', 32),
    (10,10, 1, 24.95, 'USD', 'bottle', 42)
ON CONFLICT (pricing_id) DO NOTHING;

-- ---- Re-sync identity sequences so future inserts pick up after seeded IDs ----
SELECT setval(pg_get_serial_sequence('public.product_brand',                     'brand_id'),                     (SELECT COALESCE(MAX(brand_id), 1)                     FROM public.product_brand),                     true);
SELECT setval(pg_get_serial_sequence('public.products',                          'product_id'),                   (SELECT COALESCE(MAX(product_id), 1)                   FROM public.products),                          true);
SELECT setval(pg_get_serial_sequence('public.product_goals',                     'product_goal_id'),              (SELECT COALESCE(MAX(product_goal_id), 1)              FROM public.product_goals),                     true);
SELECT setval(pg_get_serial_sequence('public.product_population_restrictions',   'population_restriction_id'),    (SELECT COALESCE(MAX(population_restriction_id), 1)    FROM public.product_population_restrictions),   true);
SELECT setval(pg_get_serial_sequence('public.product_med_interactions',          'med_interaction_id'),           (SELECT COALESCE(MAX(med_interaction_id), 1)           FROM public.product_med_interactions),          true);
SELECT setval(pg_get_serial_sequence('public.product_dietary_flags',             'dietary_flag_id'),              (SELECT COALESCE(MAX(dietary_flag_id), 1)              FROM public.product_dietary_flags),             true);
SELECT setval(pg_get_serial_sequence('public.product_pricing',                   'pricing_id'),                   (SELECT COALESCE(MAX(pricing_id), 1)                   FROM public.product_pricing),                   true);
SELECT setval(pg_get_serial_sequence('public.dataset_versions',                  'dataset_version'),              (SELECT COALESCE(MAX(dataset_version), 1)              FROM public.dataset_versions),                  true);

COMMIT;

-- =====================================================================
-- Done. Quick sanity check:
--   SELECT p.product_name, e.trust_score, e.evidence_score, e.value_score
--   FROM products p JOIN product_estimation_dl e USING (product_id)
--   ORDER BY e.trust_score DESC;
-- =====================================================================
