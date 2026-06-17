# Data Scraping Pipeline — Plan & Reference

> Source: this folder ([`data_scraping/`](.)) — the active 13-agent ingestion pipeline that turns one product page URL into a ready-to-run Supabase `INSERT` script.
>
> Companion docs: [`../CLAUDE.md`](../CLAUDE.md) (project root, brief overview) · [`../docs/plan_material/PLAN_GAIA_GRADE_PRD_specification.md`](../docs/plan_material/PLAN_GAIA_GRADE_PRD_specification.md) (PRD) · [`../docs/plan_material/PLAN_PRAKSE_AK.md`](../docs/plan_material/PLAN_PRAKSE_AK.md) (internship report — historical context).

---

## 0. The big idea

The data-scraping pipeline is **the part of the project that actually fills the Supabase database**. Every product in tealGaia has to come from somewhere — and that "somewhere" is a public supplement-product page on the US market (iHerb, Amazon, brand sites, etc.). Doing the page-to-database transformation by hand is infeasible at scale, so we automate it with a chain of 13 specialized Claude agents that each do exactly one thing:

```
URL → 9 parallel scrapers → JSON compiler → scoring agent → SQL compiler → ready-to-run Supabase transaction
```

The design is deliberately **strict and boring**:
- Every agent has its own runtime prompt and a schema reference (`commonEx.json`).
- Every agent fills the *whole* 28-table schema but only populates the columns inside its specialty — everything else is `null` / `[]`.
- Agents cannot invent data. Missing input → `null`. The database design relies on this.
- Failures are explicit: any agent that can't finish writes a `problem_<agent>_agent.txt` instead of a partial output, and the orchestrator's checkpoint catches it.

The output is **one file**: `compiled_SQL_query.txt` — a single Supabase transaction (`begin;` ... `commit;`) the human pastes into the Supabase SQL editor. After that, the product exists in the DB and can be ranked by the recommendation algorithm.

---

## 1. Folder layout

```
data_scraping/
├── PLAN_data_scraping_pipeline.md        ← this file
│
├── orchestration_folder/                 ← Agent 1 — the Orchestrator
│   └── context/
│       ├── general_intro.txt             ← pipeline overview + per-agent role descriptions
│       ├── DB_structure.txt              ← full Supabase schema (39 tables, raw + _dl)
│       ├── data_layer_intro.txt          ← scoring formulas in pseudocode
│       └── orchestration_claude_agent_prompt.md  ← Orchestrator's runtime prompt
│
├── agents/                               ← Agents 2–11
│   ├── 2_text_reader_agent/              ← page text extraction
│   ├── 3_picture_analyzer_agent/         ← image / label extraction
│   ├── 4_clinical_evidence_analyzer_agent/   ← clinical evidence (studies, citations)
│   ├── 5_certificate_evidence_analyzer_agent/  ← certifications (NSF, USP, GMP, ...)
│   ├── 6_anecdotal_evidence_analyzer_agent/   ← user comments / reviews (sampled)
│   ├── 7_rating_score_analyzer_agent/    ← star rating widget
│   ├── 8_value_rating_analyzer_agent/    ← value sub-rating (often absent)
│   ├── 9_safety_score_analyzer_agent/    ← safety signals (text + images)
│   ├── 10_trust_score_analyzer_agent/    ← trust signals (text + images)
│   └── agents_facts_OUT/                 ← landing zone for *_OUT.json + Agent 11
│       ├── JSON_compilier_agent_prompt.md   ← Agent 11's runtime prompt
│       └── commonEx.json                 ← shared 28-table schema
│
├── scoring/                              ← Agent 12 — runs scoring.py
│   ├── scoring.py                        ← canonical scoring script (CLI, 428 lines)
│   └── context/
│       ├── scoring_agent_prompt.md       ← Agent 12's runtime prompt
│       ├── data_layer_instruction.txt    ← scoring formulas in pseudocode
│       ├── commonEx.json
│       └── commonEx_dl_Ex.json           ← _dl-table schema reference
│
└── compiled/                             ← Agent 13 — final SQL compilation
    └── context/
        ├── sql_query_compiler_agent_prompt.md   ← Agent 13's runtime prompt
        ├── example.json                  ← strict SQL INSERT template (487 lines)
        ├── data_layer_instruction.txt
        ├── commonEx.json
        └── commonEx_dl_Ex.json
```

Inside each scraping-agent folder under `agents/<n>_<name>/`:
- `<name>_agent_prompt.md` — the runtime prompt
- `commonEx.json` — the shared 28-table schema reference (same file copied into each)

---

## 2. The pipeline at a glance

```
HUMAN INPUT
  URL · brand_id · product_id · dataset_version=1 · product_goal_id
        │
        ▼
┌─────────────────────────────────────────────────────────────────────┐
│  STAGE 1  — 9 parallel scrapers (Agents 2–10)                       │
│                                                                     │
│  Each agent navigates to the URL, extracts its specialty,           │
│  writes <name>_OUT.json into agents_facts_OUT/                      │
│                                                                     │
│  ┌──────────────────────────────┐                                   │
│  │ Text Reader (2)              │ ──┐                               │
│  │ Picture Analyzer (3)         │ ──┤                               │
│  │ Clinical Evidence (4)        │ ──┤                               │
│  │ Certificate Evidence (5)     │ ──┤                               │
│  │ Anecdotal Evidence (6)       │ ──┼─▶  agents_facts_OUT/          │
│  │ Rating Score (7)             │ ──┤    9 × <name>_OUT.json        │
│  │ Value Rating (8)             │ ──┤                               │
│  │ Safety Score (9)             │ ──┤                               │
│  │ Trust Score (10)             │ ──┘                               │
│  └──────────────────────────────┘                                   │
└────────────────────────────┬────────────────────────────────────────┘
                             │ Checkpoint 1 — verify all 9 OUT files
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│  STAGE 2 — JSON Compiler (Agent 11)                                 │
│  Reads all 9 OUT files, unions data without duplication,            │
│  writes a single product_facts.json into scoring/                   │
└────────────────────────────┬────────────────────────────────────────┘
                             │ Checkpoint 2 — verify product_facts.json
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│  STAGE 3 — Scoring Agent (Agent 12)                                 │
│  Runs scoring.py on product_facts.json,                             │
│  writes scoring_output.json,                                        │
│  moves both files into compiled/                                    │
└────────────────────────────┬────────────────────────────────────────┘
                             │ Checkpoint 3 — verify both JSONs in compiled/
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│  STAGE 4 — SQL Query Compiler (Agent 13)                            │
│  Reads both JSONs, emits compiled_SQL_query.txt                     │
│  (single begin; ... commit; transaction)                            │
└────────────────────────────┬────────────────────────────────────────┘
                             │ Checkpoint 4 — verify compiled_SQL_query.txt
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│  STAGE 5 — Cleanup + report                                         │
│  Delete intermediate JSONs; keep compiled_SQL_query.txt;            │
│  hand to human; pipeline ready for next URL.                        │
└─────────────────────────────────────────────────────────────────────┘
```

**Concurrency model:** Stage 1 is the **only** parallel stage. Stages 2–4 are strictly sequential — each waits for the previous checkpoint.

---

## 3. The Orchestrator (Agent 1)

The orchestrator is the **boss**. It does **not** scrape, score, or write SQL itself. Its only responsibilities:

1. Receive the run inputs from the human.
2. Fire agents in the correct order (parallel in Stage 1, serial after).
3. Verify file outputs at every checkpoint.
4. Report the final result (or halt with a clear error).

### Run-time inputs from the human
```
URL:               <product page URL>
brand_id:          <int>
product_id:        <int>
dataset_version:   1   (always)
product_goal_id:   <int — increments per goal row>
```

These flow through every downstream agent untouched. The orchestrator never invents or modifies them.

### New brand vs existing brand
- If the brand is **new** → SQL Compiler includes the full `INSERT INTO product_brand` block.
- If the brand is **already in the DB** → orchestrator passes the existing `brand_id` and tells Agent 13 to **skip** the `product_brand` insert. Only the product and its related rows are inserted.

### Halt protocol
If any checkpoint fails, the orchestrator reports:
```
🛑 PIPELINE HALTED — Checkpoint [N]
Missing: [filename]
Expected at: [path]
Do not re-run automatically.
Awaiting human instruction.
```
No automatic retries. Failures are visible.

### The 4 checkpoints

| # | After stage | Verifies |
|---|-------------|----------|
| 1 | Parallel scrapers | All 9 `<name>_OUT.json` files exist in `agents/agents_facts_OUT/` |
| 2 | JSON Compiler | `scoring/product_facts.json` exists |
| 3 | Scoring Agent | Both `compiled/product_facts.json` and `compiled/scoring_output.json` exist |
| 4 | SQL Compiler | `compiled/compiled_SQL_query.txt` exists |

Cleanup (Stage 5) only happens **after** Checkpoint 4 confirms the final SQL file is in place. The intermediate JSONs are deleted; the final SQL stays.

---

## 4. The 9 parallel scrapers (Stage 1, Agents 2–10)

All nine fill the **whole** 28-table `commonEx.json` schema, but each only populates fields inside its specialty — everything else stays `null` / `[]`. Each writes **one** file: `<name>_OUT.json` into `agents/agents_facts_OUT/`.

### Universal hard rules (every scraper)
- **No invention.** Field absent on the page → `null`. Never fabricate.
- **Null over omission.** Output JSON always contains every key from `commonEx.json`.
- **Schema compliance is absolute.** Field names, types, and enum values must match `commonEx.json` exactly.
- **English only.** The product is for the US market.
- **`source_url` is sacred.** Written character-for-character from the input URL.
- **IDs are sacred.** `brand_id`, `product_id`, `dataset_version`, `product_goal_id` flow through unchanged.
- **Halt over partial output.** If anything blocks completion, write `problem_<agent>_agent.txt` instead of a partial JSON.

### Agent 2 — Text Reader
**Specialty:** all page **text**, including content hidden behind interactions.
- Must actively interact: click through every tab, expand every accordion, page through review widgets, trigger lazy-loading by scrolling, read tooltip text, inspect source for hidden DOM.
- Cannot read images — leaves label-only fields (Supplement Facts, allergen badges, etc.) `null` for Agent 3 to fill.
- Output is intentionally incomplete. An accurate-but-incomplete output is correct; a complete-but-fabricated output corrupts the DB.

### Agent 3 — Picture Analyzer
**Specialty:** all page **images**, including the Supplement Facts panel, certification badges, allergen notices, warning blocks, packaging text.
- Navigates through carousels, galleries, zoom views.
- The most important agent for label-printed data — text-only Agent 2 can't see any of it.
- Same "no invention" rule: if it's not legible in any image, it's `null`.

### Agent 4 — Clinical Evidence Analyzer
**Specialty:** clinical evidence — studies, trials, scientific references.
- **Strictness:** marketing claims with no citation are **never** valid. "Backed by science" with no link → 0 evidence.
- **Validity:** must be a real study, trial, or numbered citation, either inline on the page or in a "References" / "Sources" / "Studies" section.
- **Navigation depth = 1.** May follow links from the product page once, but does not click further.
- **`reason_score = 1.2` always.** No 0.2 / 0.8 for clinical evidence — any valid clinical evidence is already significant. Invalid → not recorded at all.
- Fills `product_evidences.clinical_evidences_count` and per-citation rows in `product_evidence_reasons` (with `evidence_reason_flag = "clinical"`).

### Agent 5 — Certificate Evidence Analyzer
**Specialty:** certifications — NSF, USP, GMP, iGen, Kosher, Halal, USDA Organic, Non-GMO Project, Informed Sport, B Corp, etc.
- **Validity:** badge image, text mention, or link to a certification document — any of these counts. Generic "independently tested" without a body name does **not**.
- **Navigation depth = 1.** May follow certification-document links once.
- **`reason_score = 1.2` always.**
- Fills `product_evidences.cirtificate_evidences_count` (note: the schema spelling is `cirtificate_*` — typo preserved across the whole codebase), per-cert rows in `product_evidence_reasons` (`evidence_reason_flag = "certificate"`), and `product_certification` rows.

### Agent 6 — Anecdotal Evidence Analyzer
**Specialty:** user reviews and comments — sampled, not exhaustive.
- **Source restriction:** only comments visible on or paginated within the product page. No external review sites, no Google search results, no random testimonials.
- **Sampling table** (round down to the threshold):

  | Actual comments on page | Collect |
  |-------------------------|---------|
  | 0 | 0 |
  | 1 | 1 |
  | 2–4 | 2 |
  | 5–9 | 2 |
  | 10–19 | 3 |
  | 20–49 | 5 |
  | 50–99 | 10 |
  | 100–499 | 20 |
  | 500–999 | 30 |
  | 1000–9999 | 50 |
  | 10000+ | 100 (cap) |

- Must determine the **true total** count first (e.g. "1–4 of 111 Reviews" → 111, not 4), then paginate to reach the sampled count, picking a representative mix (positive / neutral / negative).
- **`reason_score` reflects sentiment:** `1.2` strongly positive · `0.8` neutral or mixed · `0.2` negative.
- **Anti-padding rule:** marketing copy, brand-written Q&A, "Why customers love this" blurbs are **not** comments. A real comment has user attribution (username, date, star rating). If after full pagination the page genuinely has fewer real comments than the sampling target — collect what's there and stop. Don't pad.
- Fills `product_evidences.anecdotal_evidences_count` and per-comment rows in `product_evidence_reasons` (`evidence_reason_flag = "anecdotal_review"`).

### Agent 7 — Rating Score Analyzer
**Specialty:** the star-rating widget.
- Records raw values exactly as shown — `overall_rating_value` (e.g. 4.6), `rating_max` (almost always 5), `rating_n` (vote count), `rating_source` (platform name like "Bazaarvoice"), `rating_url`.
- Checks **two locations**: near the product title at the top, and inside the dedicated reviews section further down. Uses the more detailed version if both appear.
- Does **not** normalise. `product_rating_0_100` stays `null` — that's Agent 12's job.
- Fills only `product_rating`.

### Agent 8 — Value Rating Analyzer
**Specialty:** the **separate** "Value" sub-rating inside reviews — distinct from the overall star rating.
- **Absence is normal** — about 50–60% of pages don't have one.
- Lives almost always inside the reviews section under "Average Customer Ratings", as a sub-bar labeled "Value" alongside others like "Effectiveness".
- The vote count for the value rating is the **same** as the overall review count (shared reviewer pool).
- Critical anti-confusion rule: never use the overall star rating as a substitute for the value rating. If no explicit "Value" sub-rating exists → all fields `null`.
- Fills only `product_values`.

### Agent 9 — Safety Score Analyzer
**Specialty:** every safety signal on the page — warnings, contraindications, restrictions, drug interactions, allergen notices.
- Reads **both text and images** (scope overlap with Agent 3 is intentional — safety is critical).
- **`reason_score` reflects severity** (lower = more dangerous):
  - `0.2` — genuinely dangerous (overdose risk, serious adverse effects, contraindications for medical conditions)
  - `0.8` — standard caution ("consult a doctor", not suitable for pregnant/nursing without medical advice)
  - `1.2` — routine language (keep out of reach of children, storage instructions, FDA disclaimer)
- **Status flag logic:**
  - `adults_only` → `population_status_flag: "allowed"` (intended for this group)
  - `not_intended_for_children` → `population_status_flag: "restricted"`
  - "allowed with caveat" → `"partially_allowed_restricted"`
- Fills 7 tables: `product_safety` · `product_safety_reasons` · `product_safety_warnings` · `product_warning` · `product_contraindications` · `product_med_interactions` · `product_population_restrictions`.

### Agent 10 — Trust Score Analyzer
**Specialty:** trust signals — review volume, verified-buyer badges, doctor recommendations, repeat-purchase indicators, brand credibility.
- Reads **both text and images** (label may say "Pharmacist Recommended" or "#1 Brand").
- **Two outputs per signal:** a `reason_score` (strength) AND a `trust_status_flag` (direction):
  - `trust_status_flag` ∈ `positive` / `negative` / `other`
  - `reason_score`: `1.2` strong (high review volume, verified-platform badge, doctor recommendation, long-term-use mentions) · `0.8` moderate · `0.2` weak (very few reviews, generic unverified testimonials, inconsistent reviews)
- Fills `product_trust` and `product_trust_reasons`.

### Reason-score / status-flag taxonomy summary

| Agent | reason_score behaviour | Notes |
|-------|------------------------|-------|
| 4 (clinical) | `1.2` only | If valid → 1.2. If not → not recorded. |
| 5 (certificate) | `1.2` only | Same as above. |
| 6 (anecdotal) | `1.2` / `0.8` / `0.2` (sentiment) | Most signal-bearing agent for evidence. |
| 9 (safety) | `1.2` / `0.8` / `0.2` (severity, **lower = more dangerous**) | Inverted intuition — be careful. |
| 10 (trust) | `1.2` / `0.8` / `0.2` (strength) | Plus `trust_status_flag` direction. |

The **safety axis is inverted** relative to evidence/trust: there, lower `reason_score` means *more dangerous* (more important signal), not weaker. The scoring math accounts for this — see §7.

---

## 5. JSON Compiler (Stage 2, Agent 11)

Single job: **merge the 9 individual scraping outputs into one `product_facts.json`** that strictly follows `commonEx.json`.

Input: all 9 `<name>_OUT.json` files in `agents/agents_facts_OUT/`.
Output: `data_scraping/scoring/product_facts.json`.

### Merge logic

**Singleton tables** (`products`, `product_brand`, `product_pricing`, `product_rating`, `product_values`, `product_evidences`, `product_safety`, `product_trust`, `product_availability`, `product_subscription`):
- For each field, take the first non-null value across the 9 inputs.
- On conflict, prefer the specialist agent for that field:
  - `product_rating` → trust the Rating Score Analyzer
  - `product_values` → trust the Value Rating Analyzer
  - `product_evidences` → merge counts from Clinical (Agent 4) + Certificate (Agent 5) + Anecdotal (Agent 6); sum into `evidence_count`
  - `product_safety` → trust the Safety Score Analyzer
  - `product_trust` → trust the Trust Score Analyzer
  - General product info → prefer Text Reader, fall back to Picture Analyzer

**Multi tables** (everything else):
- Union all rows, then deduplicate by the table's semantic key:
  - `product_certification` → by `certification_name`
  - `product_supplement_fact` → by `ingredient_name`
  - `product_allergens` → by `allergen_name`
  - `product_safety_reasons` → by `safety_reason_flag` + `text_snippet`
  - `product_evidence_reasons` → by `evidence_reason_flag` + `text_snippet` + `source_url`
  - `product_trust_reasons` → by `trust_reason_flag` + `text_snippet`
- If duplicates carry complementary fields → merge non-null values rather than dropping rows.

### ID embedding
All IDs flow from the orchestrator unchanged:
- `product_id`, `brand_id`, `dataset_version` — verbatim
- `product_goal_id` — start from received value, increment by 1 per goal row in `product_goals`
- `product_evidence_id`, `product_safety_id`, `product_trust_id` — must equal `product_id` in their reason-row tables

### Halt
If any of the 9 inputs is missing or any upstream `problem_*_agent.txt` exists, halt → write `problem_JSON_compilier_agent.txt` (note: the file uses the misspelling `compilier` — preserved).

---

## 6. Scoring Agent (Stage 3, Agent 12)

Single job: **run `scoring.py` against `product_facts.json` to produce `scoring_output.json`**, then move both files into `compiled/`.

The agent does **not** invent formulas, **not** modify `scoring.py`, **not** edit `product_facts.json`, **not** post-process `scoring_output.json`. The script is the single source of truth for the `_dl` math.

### CLI
```
python scoring.py \
  --input  /data_scraping/scoring/product_facts.json \
  --output /data_scraping/scoring/scoring_output.json \
  --product-id <product_id from Orchestrator>
```

The same `product_id` becomes all 5 record IDs (`product_rating_id`, `product_value_id`, `product_evidence_id`, `product_safety_id`, `product_trust_id`).

### scoring.py field mapping

The script extracts these inputs from `product_facts.json`:

| `product_facts.json` path | scoring.py input |
|---------------------------|------------------|
| `product_rating.overall_rating_value` | rating value |
| `product_rating.rating_max` | rating scale max |
| `product_rating.rating_n` | rating vote count |
| `product_values.overall_value_value` | value rating value |
| `product_values.value_max` | value scale max |
| `product_values.value_n` | value vote count |
| `product_evidence_reasons[*].reason_score` filtered by `evidence_reason_flag ∈ {clinical, certificate, anecdotal_review}` | `clinical_set` / `certificate_set` / `anecdotal_set` |
| `product_safety_reasons[*].reason_score` | `safety_reasons_set` |
| `product_trust_reasons[*].reason_score` | `trust_reasons_set` |

Missing singleton fields → passed as `None`. Empty reason lists → passed as `[]`. The `compute_*` functions handle both gracefully.

### Output structure
`scoring_output.json` has 5 top-level keys, each with a `helpers` (intermediate values, transparency) block and a `data_inserts` (DB-bound values) block:
```
product_rating · product_value · product_evidence · product_safety · product_trust
```

### Move to compiled/
After producing `scoring_output.json`, the agent **copies/moves both files** into `data_scraping/compiled/`:
```
compiled/product_facts.json
compiled/scoring_output.json
```

### Halt
If `product_facts.json` is missing, `scoring.py` errors, or output is malformed → halt and write `problem_scoring_agent.txt`.

---

## 7. Scoring math (`scoring.py`) — what gets computed

All 5 scores return `int` 0–100 and end up in the `*_dl` derived-layer tables. Constants are **tuned** — do not modify.

### Rating score (and identical Value score)
Inputs: `overall_rating_value`, `rating_max`, `rating_n`. Constants: `rating_n_ref = 20`, `rating_trust_sensitivity = 3`.

```python
rating_base_0_100        = int((overall_rating_value / rating_max) * 100)
rating_trust_w_unbounded = (log10(rating_n + 1) / log10(rating_n_ref + 1)) * rating_trust_sensitivity
rating_trust_w           = 1 / (1 + exp(-(rating_trust_w_unbounded - 2)))     # sigmoid
product_rating_0_100     = rating_trust_w * rating_base_0_100
```

The `log10`-then-`sigmoid` shape **dampens thin-vote scores** — a 5-star product with 3 reviews gets penalised hard, a 4.5-star product with 4000 reviews gets close to its base rating.

### Evidence score
Per evidence type (clinical / certificate / anecdotal), with weights tuned through testing:

| Type | Weight |
|------|--------|
| Clinical | 1.5 |
| Certificate | 1.2 |
| Anecdotal | 0.8 |

```python
# per type:
avg          = mean(reasons_set)
unbounded    = weight * avg * log10(1 + count(reasons_set))
score_0_100  = int(((1 - exp(-unbounded)) / (1 + exp(-unbounded))) * 100)   # tanh-style sigmoid

# combined:
evidence_score_0_100 = int((clinical_0_100 + certificate_0_100 + anecdotal_0_100) / 3)
```

The `evidence_best_level_flag` is set to whichever of `{clinical, certificate, anecdotal}` had the highest 0–100 score.

### Safety / Trust score (identical formula)
```python
linnorm        = sum(reasons_set) / count(reasons_set)
linrew         = linnorm * log10(count + 2)
score_0_100    = int((1 / (1 + exp(-(linrew - 2)))) * 100)                   # sigmoid centred at 2
```

More signals of higher quality → higher score; very few signals → score stays low regardless of their individual quality. Note the safety axis is inverted at the input level (lower `reason_score` = more dangerous), but the math doesn't care — it just averages and weights by count.

### Where the scores end up

| Score | Lives in |
|-------|----------|
| Rating | `product_rating_dl` |
| Value | `product_values_dl` |
| Evidence (overall) + per-type | `product_evidences_dl` |
| Safety | `product_safety_dl` |
| Trust | `product_trust_dl` |
| **All 5 final scores aggregated** | `product_estimation_dl` (the per-product top-line row used by the recommendation algorithm at request time) |

---

## 8. SQL Query Compiler (Stage 4, Agent 13)

Single job: **read both `product_facts.json` (raw) and `scoring_output.json` (`_dl`), emit `compiled_SQL_query.txt`** — one Supabase transaction (`begin;` ... `commit;`) ready to paste into the SQL editor.

The agent does **not** invent values, **not** recompute scores, **not** scrape, **not** modify input JSONs. Read inputs, map to SQL, save output.

Input: both JSONs in `compiled/`.
Output: `compiled/compiled_SQL_query.txt`.
Strict template: `compiled/context/example.json` (table order + column order).

### Where each value comes from

| Source | Tables |
|--------|--------|
| `product_facts.json` (raw) | `product_brand` · `products` · `product_pricing` · `product_rating` · `product_values` · `product_evidences` · `product_safety` · `product_trust` · `product_availability` · `product_subscription` · `product_serving` · `product_supplement_fact` · `product_allergens` · `product_certification` · `product_claims` · `product_contraindications` · `product_dietary_flags` · `product_population_restrictions` · `product_sex_restrictions` · `product_med_interactions` · `product_warning` · `product_safety_warnings` · `product_safety_reasons` · `product_evidence_reasons` · `product_trust_reasons` · `product_goals` · `product_goal_reasons` · `product_age_restriction_snippets` · `product_suggested_use` · `product_tradeoffs` · `product_value_snippets` |
| `scoring_output.json` → `product_rating.data_inserts` | `product_rating_dl` |
| `scoring_output.json` → `product_value.data_inserts` | `product_values_dl` |
| `scoring_output.json` → `product_evidence.data_inserts` | `product_evidences_dl` |
| `scoring_output.json` → `product_safety.data_inserts` | `product_safety_dl` |
| `scoring_output.json` → `product_trust.data_inserts` | `product_trust_dl` |
| Aggregate of all 5 final scores | `product_estimation_dl` (`estimate_version = "v1"`, `estimate_computed_at = now()`) |
| Defaults per goal | `product_goals_dl` (one row per `product_goals` row; `goal_confidence_0_100 = 41`, `goal_confidence = 0.42`, `goal_confidence_unbounded = 1.66`, `goal_reason_number = 1`, `confidence_method = "log + sigm"`, `confidence_method_version = "v1"`) |

### ID rules — strict
- **Tables where `product_id` AND the table's own `_id` use the SAME value** (the orchestrator's `product_id`):
  ```
  product_evidences · product_evidence_reasons · product_evidences_dl
  product_rating_dl · product_safety_reasons · product_safety_dl
  product_trust · product_trust_reasons · product_trust_dl
  product_values · product_values_dl
  ```
- **Tables where the `_id` column uses the literal SQL keyword `default`** (DB auto-increments):
  ```
  product_serving · product_subscription · product_supplement_fact · product_tradeoffs
  ```
- **Goal IDs:** start from the orchestrator's `product_goal_id`, increment by 1 per row in `product_goals`, `product_goals_dl`, `product_goal_reasons`.

### Other rules
- **Timestamps:** use Supabase `now()`. Never hardcode dates.
- **Multi-row INSERTs:** comma-separated value lists. Skip the entire `INSERT` if a multi table has no rows — never emit `INSERT ... VALUES ();`.
- **Null handling:** input JSON `null` → SQL `null` (lowercase, no quotes). Empty string `""` → treat as `null`.
- **String escaping:** single quote inside text → `''` (e.g. `"It's great"` → `'It''s great'`).
- **URL is sacred:** product URL written character-for-character.
- **Brand handling:** if the orchestrator says the brand already exists in the DB → **skip** the `INSERT INTO product_brand` block entirely. Otherwise include the full brand insert.

### Halt
If either input JSON is missing, an upstream `problem_*_agent.txt` is present, or the save fails → halt and write `problem_sql_query_compiler_agent.txt`. Never produce a partial SQL file.

---

## 9. Shared schema — `commonEx.json`

The same 28-table schema is referenced by every scraping agent (Agents 2–10), the JSON compiler (Agent 11), the scoring agent (Agent 12), and the SQL compiler (Agent 13). All copies in the repo are identical (~407 lines).

### Singleton vs multi tables

**Singleton** (one object per product) — 10 tables:
`products` · `product_brand` · `product_pricing` · `product_rating` · `product_values` · `product_evidences` · `product_safety` · `product_trust` · `product_availability` · `product_subscription`

**Multi** (array of rows per product) — 18 tables:
`product_supplement_fact` · `product_serving` · `product_suggested_use` · `product_allergens` · `product_certification` · `product_claims` · `product_dietary_flags` · `product_population_restrictions` · `product_contraindications` · `product_sex_restrictions` · `product_med_interactions` · `product_warning` · `product_safety_warnings` · `product_safety_reasons` · `product_evidence_reasons` · `product_trust_reasons` · `product_goals` · `product_goal_reasons` · `product_age_restriction_snippets` · `product_tradeoffs` · `product_value_snippets`

### The status-flag pattern
Restriction tables use **paired flags** to disambiguate intent:

| Flag column | Status flag column | Meaning |
|-------------|--------------------|---------|
| `population_flag = "pregnant"` | `population_status_flag = "allowed"` | Product *is* approved for pregnant users |
| `population_flag = "pregnant"` | `population_status_flag = "restricted"` | Product is **not** for pregnant users |
| `population_flag = "adults_only"` | `population_status_flag = "allowed"` | Adults-only is the allowed group |
| `population_flag = "not_intended_for_children"` | `population_status_flag = "restricted"` | Children are excluded |
| any | `*_status_flag = "partially_allowed_restricted"` | "Allowed with caveat" |

This pattern repeats across `population_*`, `contraindication_*`, `dietary_*`, `safety_*`, `trust_*`. The status flag is **non-null** by convention — it prevents the eligibility filter from silently passing unsafe products.

### Schema typo to be aware of
`cirtificate` (sic) appears throughout the schema for what should be "certificate":
- `product_evidences.cirtificate_evidences_count`
- `product_evidences_dl.cirtificate_score_0_100`
- `product_estimation_dl.cirtificate_score`

This is **intentional** — the typo is preserved across the entire codebase to keep schema/code/JSON aligned. Do not "fix" it.

---

## 10. The data layer (`_dl`) concept

A core architectural decision: **raw scraped facts** and **computed scores** are stored in *separate* tables.

| Layer | What it holds | When it changes |
|-------|---------------|-----------------|
| Raw fact tables (e.g. `product_rating`, `product_safety_reasons`) | What the agents scraped from the page — values, dates, reason rows | Only when re-scraping that product |
| `_dl` derived layer (e.g. `product_rating_dl`, `product_safety_dl`) | Computed scores, intermediate transparency values, weights | When the scoring methodology changes — without touching raw facts |

**Why this matters:** if we tune the scoring formulas later (e.g. change `rating_trust_sensitivity` from 3 to 4), we re-run `scoring.py` against the existing raw data and refresh only the `_dl` tables. The collected facts stay frozen. The data layer pattern is documented in [`orchestration_folder/context/data_layer_intro.txt`](orchestration_folder/context/data_layer_intro.txt) and the live formulas are in [`scoring/scoring.py`](scoring/scoring.py).

The `_dl` tables follow a strict 1:1 FK pattern with their source fact tables — the FK *is* the primary key:
- `product_rating_dl.product_rating_id` ← `product_rating.product_rating_id`
- `product_evidences_dl.product_evidence_id` ← `product_evidences.product_evidence_id`
- `product_safety_dl.product_safety_id` ← `product_safety.product_safety_id`
- `product_trust_dl.product_trust_id` ← `product_trust.product_trust_id`
- `product_values_dl.product_value_id` ← `product_values.product_value_id`

`product_estimation_dl` is the **per-product aggregate row** holding all 5 final scores in one place — that's what the ranking algorithm reads at request time.

---

## 11. Halt protocol — pipeline-wide

Every single agent has the same failure shape:

1. **Detect blocker** (page inaccessible, malformed JSON, upstream `problem_*` file present, save error).
2. **Do not produce a partial output.**
3. **Write `problem_<agent>_agent.txt`** with a short `AGENT / STATUS / REASON / URL` block.
4. **The next checkpoint catches it** when the expected output file is missing.
5. **The orchestrator halts** with a clear message to the human. **No automatic retries.**

This is intentional. Silent retries can pollute the DB. Visible halts force human intervention.

---

## 12. Hard rules — pipeline-wide

| # | Rule | Detail |
|---|------|--------|
| 1 | **Never invent data.** | If a value isn't on the page, it's `null`. Every agent prompt repeats this. |
| 2 | **`null` over omission.** | Output JSON always carries every key from `commonEx.json`. Don't drop keys for missing data. |
| 3 | **Schema is law.** | Field names, types, and enum values must match `commonEx.json` exactly. |
| 4 | **English only.** | The product is for the US market. |
| 5 | **IDs flow through unchanged.** | The human's `brand_id`, `product_id`, `dataset_version`, `product_goal_id` propagate verbatim. Never modify. |
| 6 | **URL is sacred.** | Written character-for-character into every `source_url` field. |
| 7 | **Halt over partial output.** | Failures produce `problem_<agent>_agent.txt`, never a half-filled JSON. |
| 8 | **`scoring.py` is the source of truth for `_dl` math.** | Formulas are tuned. Do not modify. |
| 9 | **Stages 2–4 are sequential.** | Only Stage 1 (the 9 scrapers) runs in parallel. |
| 10 | **Cleanup only after Checkpoint 4.** | Intermediate JSONs are deleted only when the final SQL is confirmed. |

---

## 13. Where this connects to the rest of the project

| Concept | Lives in | Status |
|---------|----------|--------|
| Pipeline overview (this folder summarised at top level) | [`../CLAUDE.md`](../CLAUDE.md) | Active |
| PRD that drives what the data must support | [`../docs/plan_material/PLAN_GAIA_GRADE_PRD_specification.md`](../docs/plan_material/PLAN_GAIA_GRADE_PRD_specification.md) | Spec |
| Sitemap / page IA built on top of this data | [`../docs/plan_material/PLAN_TG_flow_and_sitemap.md`](../docs/plan_material/PLAN_TG_flow_and_sitemap.md) | Spec |
| Internship report — original manual ingestion this pipeline replaces | [`../docs/plan_material/PLAN_PRAKSE_AK.md`](../docs/plan_material/PLAN_PRAKSE_AK.md) | Historical |
| DB schema (39 tables, raw + `_dl`) | [`orchestration_folder/context/DB_structure.txt`](orchestration_folder/context/DB_structure.txt) | Active |
| Scoring math (canonical) | [`scoring/scoring.py`](scoring/scoring.py) | Active |
| Scoring math (pseudocode reference) | [`orchestration_folder/context/data_layer_intro.txt`](orchestration_folder/context/data_layer_intro.txt) · [`../DBscheme/snippets/data_layer.txt`](../DBscheme/snippets/data_layer.txt) | Reference |
| Recommendation algorithm consuming this data | [`../backend/scripts_q/step1.py`](../backend/scripts_q/step1.py) (eligibility) · [`step2.py`](../backend/scripts_q/step2.py) (ranking) · [`step3.py`](../backend/scripts_q/step3.py) (explanation) | Prototype |
| Frontend that ultimately surfaces this data | [`../frontend/`](../frontend/) | **Empty** — not yet built |

---

## 14. Critical implementation notes

A few things that are non-obvious from reading the prompts in isolation:

1. **The `safety` `reason_score` axis is inverted.** Lower score = more dangerous. This is intentional and documented in Agent 9's prompt, but it's the opposite of the evidence/trust convention (lower = weaker). Don't "fix" it.
2. **The `cirtificate` typo is load-bearing.** Schema, JSON templates, scoring code, SQL — all use the misspelling. Fixing it requires touching every file in the pipeline plus the live Supabase DB.
3. **The same `product_id` becomes 5 different `*_id` values in scoring.** `scoring.py --product-id 42` makes `product_rating_id = product_value_id = product_evidence_id = product_safety_id = product_trust_id = 42`. The SQL Compiler then enforces `product_<x>_id == product_id` for the 1:1-FK tables. This is by design; do not introduce per-table ID generators.
4. **Some `_id` columns use SQL `default`, not the orchestrator's `product_id`.** The four exceptions: `product_serving`, `product_subscription`, `product_supplement_fact`, `product_tradeoffs`. These are auto-incremented by the DB. The orchestrator never knows their values.
5. **Agent 6's sampling cap is hard.** Even on 50,000-comment pages, the agent collects no more than 100 comments. This is intentional (data-quality > data-volume tradeoff for anecdotal evidence).
6. **Agents 4 and 5 are at depth = 1.** They may follow ONE link from the product page. They do not click through chains of links, even if those would lead to more evidence.
7. **The 9-parallel-then-strictly-sequential structure is non-negotiable.** Running anything else in parallel breaks the assumption that downstream agents have stable inputs.
8. **Cleanup happens after, not before, the final SQL is confirmed.** If Stage 4 fails, the intermediate JSONs are still on disk to debug from. Only Stage 5 (after Checkpoint 4 passes) deletes them.
9. **`scoring.py` constants are tuned values.** `rating_n_ref = 20`, `rating_trust_sensitivity = 3`, evidence weights `1.5/1.2/0.8`, safety/trust sigmoid centre = 2. These are not magic numbers — they were arrived at through manual testing with real data ([`../DBscheme/snippets/scoring_output.json`](../DBscheme/snippets/scoring_output.json) is a sample).
10. **The pipeline is single-product.** One URL in, one SQL transaction out. Bulk ingest = re-run the orchestrator per URL. There is no batch mode by design — failures are easier to diagnose per-product.
