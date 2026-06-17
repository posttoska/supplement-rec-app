# Frontend — Identity & Plan Summary

> **Scope.** This document summarises everything the four files in this folder say about the frontend: the site map, the user flow, the wireframes, and the implementable spec.
>
> **Sources in this folder:**
> 1. [`GAIA GRADE PRD specification.docx`](GAIA%20GRADE%20PRD%20specification.docx) — the implementable PRD (already summarised at [`../../docs/PLAN_GAIA_GRADE_PRD_specification.md`](../../docs/PLAN_GAIA_GRADE_PRD_specification.md))
> 2. [`TG flow and sitemap.docx`](TG%20flow%20and%20sitemap.docx) — the page-by-page sitemap (already summarised at [`../../docs/plan_material/PLAN_TG_flow_and_sitemap.md`](../../docs/plan_material/PLAN_TG_flow_and_sitemap.md))
> 3. [`map.png`](map.png) — site information-architecture diagram (this file)
> 4. [`PSS.drawio.png`](PSS.drawio.png) — user-flow wireframe with 6 screen mockups (this file)

---

## 0. The big idea

The frontend is a **personalised supplement recommendation web app**. The user lands on a homepage, picks one of two paths — a guided 4-step survey for a personalised list, or a power-user catalog browser — and ultimately reads detailed Product Detail pages for any individual supplement. The whole UI is in service of three load-bearing promises:

1. **Independence** — brands cannot pay for better scores; the ranking is data-driven.
2. **Safety first** — unsuitable products are removed before ranking via hard eligibility gates.
3. **Transparent explanations** — every recommendation comes with plain-language reasons.

The frontend's job is to make all of this *legible* — quick to use (2-minute quiz), clear in language ("research shows it works", not "clinical evidence demonstrates efficacy"), and honest about trade-offs.

The current state of [`../../frontend/`](../../frontend/) is **empty** — this folder holds the design contract that the eventual implementation will follow.

---

## 1. Files in this folder

| File | Type | Role |
|------|------|------|
| `GAIA GRADE PRD specification.docx` | Spec doc | Implementable contract: field names, validation, API examples, error codes, acceptance criteria. Authoritative for code. |
| `TG flow and sitemap.docx` | Design doc | Page-by-page IA: required content blocks, interactions, simplified consumer-facing copy. Authoritative for UX. |
| `map.png` | Diagram | Visual site IA tree (this folder, this file describes it below). |
| `PSS.drawio.png` | Diagram | User-flow chart with screen wireframes attached at each major step. |

The two `.md` summary files referenced above unify these into prose. This file unifies all four sources from the **frontend's** perspective specifically.

---

## 2. Sitemap (from `map.png`)

The IA diagram shows a tree rooted at **Home** with four primary paths and several leaf/utility pages.

```
Home  ─── primary actions:
  │
  ├─▶ Find my supplement   (guided path)
  │     └─▶ Guided intake questionnaire   (the 4-step quiz)
  │           └─▶ Guided results list      (personalised, ranked top-N)
  │                 └─▶ Product detail pages
  │
  ├─▶ Browse Trust Scores   (power-user path)
  │     └─▶ Search and filters list
  │           └─▶ Product detail pages
  │
  ├─▶ Categories overview
  │     ├─▶ Vitamin D
  │     ├─▶ Omega-3
  │     ├─▶ Probiotics
  │     └─▶ Other categories
  │           └─▶ Product detail pages
  │
  ├─▶ About and Trust
  │     └─▶ How we earn trust
  │
  ├─▶ Trust Score methodology
  │
  └─▶ Disclosures and FAQs
        └─▶ Privacy and cookies

Product detail pages (every entry path converges here)
  ├─▶ Feedback widget
  │     └─▶ Feedback analytics            (back-office, not user-facing)
  │
  └─▶ Challenge our score form
        └─▶ Internal moderation workflow  (back-office, not user-facing)
```

### Convergence point — Product Detail pages

Every browsing path on the site eventually leads to a single shared **Product Detail page** template. From there the user has two write-back routes (the green branches in the diagram):

- **Feedback widget** — the small "Was this review helpful?" UI that flows into back-office analytics.
- **Challenge our score form** — a structured dispute form (CHFORM in the sitemap doc) that flows into an internal moderation workflow.

These two write-back routes are user-visible at the product-page level but their downstream destinations (`Feedback analytics`, `Internal moderation workflow`) are **internal/admin tooling**, not consumer pages.

### Page colour coding in the diagram (visual signal)
- **Blue** — guided personalised flow (Find my supplement, Guided intake questionnaire, Guided results list).
- **Purple** — catalog/database flow (Browse Trust Scores, Search and filters list).
- **Red** — categories (Categories overview, Vitamin D, Omega-3, Probiotics, Other categories).
- **Orange** — trust/transparency utility pages (About and Trust, Trust Score methodology, Disclosures and FAQs).
- **Teal** — feedback widgets (Feedback widget, Challenge our score form).
- **Dark grey** — sub-pages (How we earn trust, Privacy and cookies).
- **Purple-pink** — internal tooling (Internal moderation workflow).
- **Light purple** — the convergence node (Product detail pages).

---

## 3. User flow (from `PSS.drawio.png`)

The PSS diagram is a flowchart annotated with six screen wireframes (IMG1–IMG6). It mirrors the PRD's "System flow overview" (§4) but adds screen-level mockups at each major step.

### The flow, top to bottom

```
                                ┌───────────────────────┐
                                │  A[Landing]           │ ◀── IMG1: START PAGE
                                │  "Personalised        │     Two CTAs visible:
                                │   Supplement Survey"  │     • Find what works for me
                                └─────┬─────────────┬───┘     • Browse all scores
                                      │             │
                  Find what            │             │  Browse
                  works for me         │             │  all scores
                                      ▼             ▼
                          ┌──────────────────┐  ┌──────────────────┐
                          │ B[Create survey  │  │ I[Product index] │ ◀── IMG2: NON-SURVEY
                          │   session]       │  │                  │     CATALOG PAGE
                          └────┬─────────────┘  └─────────┬────────┘     (grid of products)
                                │                          │
                                │              Find        ▼
                                │              what       ┌──────────────────┐
                                │              works ────▶│ J[Product detail]│ ◀── IMG3: PRODUCT
                                │              for me     │                  │     PAGE
                                │                          └──────────────────┘
                                ▼
            ┌─────────────────┐    ┌──────────────┐    ┌────────────────────────┐    ┌────────────────────┐
            │ S1[Step 1 —     │ ─▶ │ S2[Step 2 — │ ─▶ │ S3[Step 3 — Safety and │ ─▶ │ S4[Step 4 —        │
            │ Persona & age]  │    │  Goals]      │    │ dietary preferences]   │    │ Priorities sliders]│
            └─────────────────┘    └──────────────┘    └────────────────────────┘    └────────┬───────────┘
                                                                                                │
                                                            ◀── IMG4: SURVEY PAGE              │
                                                                  (single template for          │
                                                                   all 4 steps)                 │
                                                                                                ▼
                                                                                      ┌─────────────────────┐
                                                                                      │ C[Compute           │
                                                                                      │  recommendations]   │
                                                                                      └──────────┬──────────┘
                                                                                                  │
                                                                                                  ▼
                                                                                ┌────────────────────────┐
                                                                                │ G{Authenticated?}      │
                                                                                └─────┬───────────┬──────┘
                                                                              n      │           │      y
                                                                                      ▼           ▼
                                                                        ┌──────────────┐    ┌─────────────┐
                                                                        │ L[Login gate]│    │ R[Results — │ ◀── IMG5: COMPLETED
                                                                        └──┬────────┬──┘    │   full]     │     SURVEY CATALOG
                                                                            │        │       └─────────────┘     (ranked product
                                                                            │        │                              list)
                                                                  LOGIN ────┘        └──── SIGN UP
                                                                            │              │     ◀── IMG6: LOG IN /
                                                                            ▼              ▼          SIGN UP PAGE
                                                                        ┌────────────────────┐
                                                                        │     R[Results —    │
                                                                        │       full]        │
                                                                        └────────────────────┘
                                                                            │
                                                                            └──── Exit ────▶ X[Exit flow]
```

### The 6 screens in the wireframe

| # | Screen | Purpose | Visual content |
|---|--------|---------|----------------|
| **IMG1** | **START PAGE** (Home / Landing) | Path selection | Heading "Personalised Supplement Survey", two stacked CTA cards: *"Find what works for me"* and *"Browse all scores"*, each with a button |
| **IMG2** | **NON-SURVEY CATALOG PAGE** (Product index) | Power-user catalog | Grid of product cards (≈6 visible), each a small thumbnail + name + score (the unguided browse experience) |
| **IMG3** | **PRODUCT PAGE** (Product detail) | Per-product reading | Heading + body text + a square thumbnail (label image), block of descriptive copy below |
| **IMG4** | **SURVEY PAGE** (one template for all 4 steps) | Quiz interaction | Heading + sub-heading + a vertical list of input rows (single template; the form fields differ by step but the chrome is shared) |
| **IMG5** | **COMPLETED SURVEY CATALOG PAGE** (Results — full) | Personalised ranked list | Same grid layout as the catalog page but populated with the user's personalised top-N results (looks structurally similar to IMG2 but is generated post-compute) |
| **IMG6** | **LOG IN / SIGN UP PAGE** | Auth gate | Centred card titled "Title" with subtitle, several input rows, a primary "Submit" button (covers both login and signup variants) |

### Critical observations from the wireframe

1. **The Product Detail page is reachable two ways pre-survey.** From the *Browse all scores* path (`I[Product index]` → `J[Product detail]`), and via the loop-back arrow labelled *"Find what works for me"* on the Product Detail page (which sends the user back to the survey to get a personalised score for that product). This matches the PRD §3.1 entry points and confirms the product detail page is itself a survey entry point.
2. **The auth gate is between Compute and Results — not in the survey.** Compute (`C`) runs first, then `G{Authenticated?}` decides whether to show the full results or interpose the login gate. **Compute does not require auth.** This is a deliberate design choice: a `recommendation_id` exists before the user signs up, and the login gate's purpose is *display* gating, not *compute* gating. Matches PRD §11.1.
3. **`Exit` is a real terminal state.** The login-gate node has three outgoing edges — Login, Sign Up, and Exit — and Exit goes to `X[Exit flow]`. This is the only branch in the whole flow that does not converge on Results. Worth designing for: the user explicitly chose not to authenticate and we should clean up gracefully (preserve the recommendation server-side under the `session_id` so they can come back, but clear local state).
4. **The Survey Page wireframe is one template.** Steps 1–4 share visual chrome (header, sub-header, vertical input list); only the form fields differ. This means one component (e.g. `<SurveyStep>`) parameterised by step number, not four separate page templates.
5. **IMG2 and IMG5 use the same grid layout.** The non-survey catalog and the personalised results list look structurally identical — the difference is the data feeding them and probably some additional explanation chips on the personalised cards. One reusable `<ProductGrid>` component can serve both.

---

## 4. Reconciled page list (combining map.png + sitemap.docx + PRD)

Here is the canonical list of frontend pages, with each page tagged by which source defined it. Where sources disagree, the PRD wins for behaviour.

| # | Page | In `map.png` | In sitemap doc | In PRD | Notes |
|---|------|:-:|:-:|:-:|------|
| 1 | **Home / Landing** | ✓ | ✓ (HOMEPAGE) | ✓ (§5) | Two main CTAs, trust strip, featured categories. |
| 2 | **Find My Supplement — Guided Intake (FMS_Q)** | ✓ | ✓ | ✓ (§7–10) | The 4-step survey. Single visual template (IMG4). |
| 3 | **Find My Supplement — Guided Results (FMS_R)** | ✓ | ✓ | ✓ (§14.4) | Personalised ranked list. Same grid as catalog (IMG5). |
| 4 | **Browse Trust Scores — Search & Filters (BROWSE_L)** | ✓ | ✓ | (implicit) | Power-user catalog (IMG2). |
| 5 | **Categories Overview (Main)** | ✓ | ✓ | — | Topic-based discovery; cards per category. |
| 6 | **Individual Category Pages** (Vitamin D, Omega-3, Probiotics, Other) | ✓ | ✓ | — | Standardised per-category template. |
| 7 | **Product Detail Pages** | ✓ | ✓ | (implicit) | The convergence point (IMG3). Hosts CHFORM + FBW. |
| 8 | **About & Trust (Main)** | ✓ | ✓ | — | Mission, expert review board, standards, independence. |
| 9 | **How We Earn Trust (HOWEARN)** | ✓ | ✓ | — | Sub-page of About; revenue transparency. |
| 10 | **Trust Score Methodology** | ✓ | ✓ | — | Detailed scoring explanation (40/25/20/15 split). |
| 11 | **Disclosures & FAQs (Main)** | ✓ | ✓ | — | FDA + medical + affiliate disclaimers. |
| 12 | **Privacy & Cookies (PRIV)** | ✓ | ✓ | — | Sub-page of Disclosures. |
| 13 | **Login Gate (auth interstitial)** | — | — | ✓ (§11) | IMG6. Shown after Compute if unauthenticated. |
| 14 | **Sign Up / Sign In Page** | — | — | ✓ (§14.5) | Same template as IMG6, different mode. |
| 15 | **Buying Interstitial** (affiliate disclosure modal) | — | ✓ | — | Triggered before any outbound retailer link. |
| 16 | **Exit flow** | — | — | ✓ (in §4 flow) | Terminal state when user declines auth. |

### Internal-only (not consumer-facing)
| Page | In `map.png` | Notes |
|------|:-:|------|
| Feedback analytics | ✓ | Back-office aggregation of FBW responses. |
| Internal moderation workflow | ✓ | Back-office triage of CHFORM submissions. |

---

## 5. Per-page detail (frontend-focused)

For each user-facing page, what the **frontend** has to render and which interactions it has to handle.

### 5.1 Home / Landing (IMG1)
**Visible content (from sitemap doc + IMG1):**
- Big headline: *"Stop Wasting Money on Supplements That Don't Work"* (or PRD-aligned: *"Find what works for you"*).
- Two stacked CTAs as cards:
  - `🔍 FIND WHAT I NEED` — *"2-minute quiz"* — primary, kicks off survey session
  - `📊 BROWSE ALL PRODUCTS` — *"See every rating"* — secondary, opens product index
- Trust strip: "100% independent" / "Science-based product analysis" / "Brands cannot pay for a better score".
- Featured categories: top 5 supplement categories with score ranges.
- "How it works" 3-step explainer.
- Sample product cards with small per-card CTA "View analysis".
- Newsletter signup: email input + submit + "no spam" reassurance.
- Footer: Methodology / About / Disclosures.

**Interactions:**
- Primary CTA → `POST /v1/survey-sessions` → navigate to Survey Step 1.
- Secondary CTA → navigate to Browse list.
- "View analysis" on sample card → navigate to Product Detail.
- "See full scoring method" → navigate to Methodology.

### 5.2 Find My Supplement — Guided Intake (FMS_Q, IMG4 template)

**Single visual template, four step variants.** Shared chrome:
- Title: *"Find what works for you"*.
- Subtitle: *"Answer a few questions to get personalised supplement recommendations based on your goals, safety needs, and preferences."*
- Progress: "Step X of 4" + percentage progress bar.
- Footer privacy line: *"We never sell your answers. Your privacy is protected."*
- Navigation: Previous (hidden on Step 1), Next (Steps 1–3), `Get My Results` (Step 4).

**Step 1 — Persona & age band.** Fields: `persona_type` (radio: self / child / senior / pregnant_nursing), `age_band` (select, options branch by persona). Conditional fields: `pregnancy_status` + `pregnancy_stage` (only if pregnant_nursing); `guardian_confirm` checkbox (only if child).

**Step 2 — Goals.** Fields: `primary_goal` (single select from ~9 goals), `secondary_goals` (multi-select, 0–3, can't include primary), `other_goal_text` (only if primary_goal=other, length 3–80).

**Step 3 — Safety & dietary preferences.** Fields: `pregnant_or_nursing` (boolean, auto-true & hidden if persona is pregnant_nursing), `medication_classes` (multi-select with `none` as exclusive sentinel), `dietary_preferences` (multi-select with `no_restrictions` as exclusive sentinel).

**Step 4 — Priorities sliders.** Four 1–5 integer sliders: safety, evidence, value, brand. Helper text per slider.

**Behavioural rules (all steps):**
- Disable Next until required fields are valid.
- Inline validation errors near each field.
- Preserve inputs across back/forward navigation.
- Persist session — refresh must not lose progress (`PATCH /v1/survey-sessions/{session_id}` upserts step fields).
- Keyboard navigable, visible focus states, screen-reader labels, errors associated with fields.

### 5.3 Compute & auth gate

**Compute (no UI — it's an API call):** `POST /v1/survey-sessions/{session_id}/compute` → returns a `recommendation_id`. Frontend shows a brief loading state.

**Auth gate (IMG6):**
- Shown only if user is unauthenticated post-compute.
- Headline: *"Create an account to view your results"*.
- Value bullets: *"Save results"* · *"Track changes"* · *"Get evidence updates"*.
- Form: email, password.
- Buttons: Login, Create account link, Forgot password link.
- Privacy line: *"Survey answers are not sold."* + link to deletion policy.
- **Three outcomes:** Login → Results · Sign Up → Results · Exit → `X[Exit flow]` (terminal).

### 5.4 Find My Supplement — Guided Results (FMS_R, IMG5)

**Visible content:**
- Summary of user's priorities + how they affected rankings.
- "Top 3 Best Matches" highlighted.
- Sortable list (by trust score / price / evidence strength).
- Filter strip (price range, availability, certifications).
- "Adjust Preferences" button — loops back into FMS_Q.
- Per-product card: Trust Score (0–100), match-strength indicator, evidence badges, safety alerts (if any), price comparison.
- "Filtered for safety" summary block at the top (if anything was excluded).

**Sample card copy (PRD + sitemap doc):**
```
⭐ Score: 92/100
✓ Works great for energy
✓ Very safe
✓ Good price
✗ Might upset sensitive stomachs
[ SEE DETAILS ]
```

**Reuses** the same `<ProductGrid>` component as the Browse path (IMG2), but populated from `GET /v1/recommendations/{recommendation_id}` instead of the catalog endpoint.

### 5.5 Browse Trust Scores — Search & Filters (BROWSE_L, IMG2)

**Visible content:**
- Smart search box: "Type brand, product, or ingredient".
- Easy filters bar:
  - Category: `[All] [Vitamins] [Minerals] [Herbs]`
  - Price: `[$] [$$] [$$$]`
  - Safety: `[Show only safest options]`
  - Score: `[80+ points] [90+ points]`
- Advanced filters: Trust Score range slider, certifications (NSF/USP/Non-GMO/Organic/etc.), evidence strength (Clinical / Traditional / Anecdotal), safety ratings, user-rating thresholds, availability.
- Results display: grid/list toggle, sort by relevance/score/price/ratings.
- **Compare tool**: select up to 3 products side-by-side.
- Quick-view modal for product details.

### 5.6 Categories Overview — Main + Individual Category Pages

**Main Categories Page:** cards per category — number of products scored, average trust score, top-3 products, "common questions".

**Individual Category Page (e.g. Vitamin D, Omega-3, Probiotics):** standardised four-section template:
1. **Category Education** — why it matters, common uses, key considerations, recommended dosages by age/condition.
2. **Top-Rated Products** — best overall, best value, most evidence.
3. **Comparison Tables** — key metrics across top products, dosage forms.
4. **Research Summary** — evidence strength, safety considerations.

### 5.7 Product Detail Pages (IMG3)

**Universal template — every entry path lands here.**

- **Header:** product name, brand, primary image, **overall Trust Score (0–100)** with breakdown, quick summary (best for / key benefits / considerations).
- **Score breakdown area:** interactive sliders for personal priorities → real-time score recalculation. Evidence-depth visualisation. Safety profile with interaction warnings.
- **Research & evidence:** study summaries with quality ratings, mechanism of action, traditional-use evidence, gaps in research.
- **Ingredients analysis:** per-ingredient evidence assessment, dosage adequacy, purity testing.
- **User insights:** aggregated consumer experiences, value-for-money, common positive/negative themes.
- **CHFORM ("Challenge This Score") inline section:** structured form with fields: issue category (Evidence interpretation / Safety concern / Quality issue), specific product concern, supporting evidence upload, user expertise level (consumer / professional / researcher), contact preferences. → Internal moderation workflow.
- **FBW (Feedback widget) inline section:** "Was this review helpful?" Y/N + reason picker (Science explanation confusing / Safety info missing / Price info wrong / Something else) + optional comment + satisfaction follow-up. → Feedback analytics.
- **Where to Buy:** affiliate buttons (e.g. `BUY ON AMAZON – $18.99`, `BUY ON IHERB – $19.50`) — clicking triggers the Buying Interstitial modal.

### 5.8 Buying Interstitial (modal)

Required copy before any outbound retailer link:
- Heading: *"Heads Up About How We Make Money"*
- Body bullets:
  - We show you where to buy products.
  - If you buy through our links, we get a small commission.
  - Your price stays exactly the same.
  - This never affects our scores or recommendations.
- Buttons: `CONTINUE TO STORE` / `CANCEL`.

### 5.9 Trust pages

- **About & Trust** — Our Story (mission + team), Expert Review Board (PhDs/MDs/RDs with bios), Quality Standards, Independence Statement.
- **HOWEARN — How We Earn Trust** — affiliate disclosure specifics, revenue-doesn't-influence-scores, product-testing budget, conflict-of-interest policies.
- **Trust Score Methodology** — interactive score-breakdown examples, research grading scale, update-frequency explanation. The 40/25/20/15 split (Evidence / Safety / Quality / Value).

### 5.10 Disclosures pages

- **Main Disclosures** — FDA disclaimer ("not evaluated for disease treatment"), medical disclaimer ("consult healthcare provider"), affiliate-relationship details, data-privacy overview.
- **PRIV — Privacy & Cookies** — data collection purposes, cookie usage by category, user rights, third-party sharing policies.

---

## 6. Universal frontend requirements

### 6.1 Mobile-friendly design (must)
- Big tap targets, simple scrolling, quick filters, fast loading.
- Bottom nav: `[ Home ] [ Find ] [ Browse ] [ How We Rate ]`.

### 6.2 Plain-language rules
The sitemap doc gives explicit substitution rules — use the right column on every user-facing surface:

| Avoid (jargon) | Use instead (plain) |
|----------------|---------------------|
| "Clinical evidence demonstrates efficacy" | "Research shows it works" |
| "Contraindications and adverse effects" | "Who should not take it and side effects" |
| "Methodological rigor and meta-analysis" | "How we check if research is good quality" |
| "Transparency in manufacturing processes" | "Do they make it in a clean, safe facility?" |

Product voice: *"No science degree required. No confusing jargon. Just clear, honest supplement ratings that actually make sense."*

### 6.3 Accessibility (PRD §6.3)
- Keyboard navigable controls.
- Visible focus states.
- Inputs labelled for screen readers.
- Error messages associated with their fields.

### 6.4 Privacy reassurance
- Survey footer must show the privacy line on every step.
- Account deletion path must be available via Privacy Policy or account settings.

### 6.5 Compliance disclaimers
- Results page must include: "recommendations are informational and not medical advice."
- For `child` and `pregnant_nursing` personas — show a **more prominent** disclaimer suggesting clinician consultation.

---

## 7. Cross-source consistency notes

The four sources are largely consistent but disagree on a few small points. In all cases, the **PRD wins for implementation**.

| Topic | `map.png` | sitemap doc | PRD | Resolution |
|-------|-----------|-------------|-----|------------|
| **Quiz step count** | Implicit (one box "Guided intake questionnaire") | 5 steps (goal · profile · priorities · privacy · results) | **4 steps** (persona/age · goals · safety · priorities) — auth gate is *separate*, results is a destination | Use the PRD's 4-step structure. Sitemap doc's "privacy" step folds into the per-step privacy footer; "results" is a destination, not a step. |
| **Where dietary lives** | Implicit | Step 3 alongside priority sliders | Step 3 (safety + dietary) — *separate from* Step 4 (priority sliders) | Follow PRD: dietary in Step 3, sliders in Step 4. |
| **Top tier name on results card** | n/a | "Excellent / Good / Fair / Poor" | (no tier names — uses raw 0–100 scores) | Pick one set and keep it. The current live site at gaiaproof.com uses **Proven / Good / Fair / Poor** (top tier renamed) — see [`../../gaiaproof_site_summary.md`](../../gaiaproof_site_summary.md) §4 for full ranges. |
| **15% bucket name** | n/a | "User Experience" (Pass 1) / "Value" (Pass 2) | The PRD's ranking weights are `w_evidence`, `w_value`, `w_brand` | Use **value** as the canonical name across the codebase. |
| **Privacy as a step** | n/a | A standalone quiz step | Just a footer line + post-results auth gate | Drop the standalone step. Show the privacy line on every survey step (PRD §6.1) and the auth gate after compute (PRD §11). |
| **Affiliate disclosure** | n/a | Standalone interstitial modal before outbound | Not specified | Implement the interstitial — it's the single biggest revenue-honesty point on the site and matches the project's positioning. |

---

## 8. API endpoints the frontend calls

(All from PRD §14. Bearer-token auth. JSON over HTTPS.)

| Method | Path | Frontend trigger |
|--------|------|------------------|
| `POST` | `/v1/survey-sessions` | Home page primary CTA click |
| `PATCH` | `/v1/survey-sessions/{session_id}` | Submitting any survey step |
| `POST` | `/v1/survey-sessions/{session_id}/compute` | Submitting Step 4 (`Get My Results`) |
| `GET` | `/v1/recommendations/{recommendation_id}` | Loading FMS_R results page |
| `POST` | `/v1/auth/signup` | Auth gate "Sign Up" submission |
| `POST` | `/v1/auth/login` | Auth gate "Log In" submission |

The auth-gated `GET /v1/recommendations/{id}` returns:
- `200` (authenticated) → full payload with ranked products + filtered_for_safety summary + user_profile echo.
- `401` (unauthenticated) → `error.code = AUTH_REQUIRED` plus a tiny `results_preview` payload (just `primary_goal` + `eligible_products_count`) the frontend can show on the gate to confirm the user has results waiting.

---

## 9. Component decomposition (suggested)

Given the wireframes and the sitemap, the natural component breakdown:

| Component | Reused on |
|-----------|-----------|
| `<AppShell>` — global header, footer, bottom nav | Every page |
| `<HeroDualCTA>` — two stacked CTA cards | Home |
| `<TrustStrip>` — three independence bullets | Home, About |
| `<ProductGrid>` — grid of `<ProductCard>` | Browse, FMS_R results, Categories overview, Product detail "related" section |
| `<ProductCard>` — score, name, badges, alerts, price, "View analysis" | Inside `<ProductGrid>` |
| `<SurveyShell>` — title, subtitle, progress bar, footer privacy line, prev/next nav | All 4 survey steps |
| `<SurveyStep>` — parameterised by step number; renders the right form fields | Inside `<SurveyShell>` |
| `<SliderRow>` — a 1–5 priority slider with helper text | Step 4 |
| `<AuthGateCard>` — login/signup variant of the same form | Auth interstitial, dedicated sign-in page |
| `<ProductDetailHeader>` — name, brand, image, score breakdown | Product detail |
| `<PersonalisationSliders>` — interactive cost/quality/safety/effectiveness sliders that recompute "Your Personal Score" live | Product detail |
| `<EvidencePanel>` — study summaries with quality ratings | Product detail |
| `<IngredientPanel>` — per-ingredient breakdown | Product detail |
| `<UserInsightsPanel>` — aggregated consumer experience | Product detail |
| `<CHForm>` — challenge-this-score structured form | Product detail |
| `<FBW>` — feedback widget | Product detail |
| `<BuyingInterstitial>` — modal triggered before outbound | Anywhere with affiliate links |
| `<FilterBar>` — category/price/safety/score filters | Browse, FMS_R |
| `<CompareDrawer>` — side-by-side compare of up to 3 | Browse |

---

## 10. Reference / inspiration only — not to be implemented as-is

The existing frontend at https://gaiaproof.com/ is a separate concern; see [`../../gaiaproof_site_summary.md`](../../gaiaproof_site_summary.md) for a snapshot of the public site. **Treat it as inspiration only**, per [`../../disclaimer.md`](../../disclaimer.md) — the new personal project should not adopt the prior branding.

The reference frontend tech stack — Vite + React 19 + TypeScript + Tailwind 4 — is documented at [`../../docs/plan_material/reference_project_summary.md`](../../docs/plan_material/reference_project_summary.md). Use it as a starting template for `frontend/` once implementation begins.

---

## 11. Bottom line

- **Sitemap from `map.png`**: Home → 4 primary paths (guided survey · catalog browse · categories · trust pages) → all converge on Product Detail → which has two write-back paths (FBW + CHFORM) into back-office tooling.
- **User flow from `PSS.drawio.png`**: 6 named screens (Start → Catalog → Product detail · Survey 4-step → Compute → Auth gate → Results · or → Login/Signup → Results · or → Exit).
- **Spec and copy from the two `.docx` files**: PRD is authoritative for behaviour and validation; sitemap doc is authoritative for required content blocks and consumer-facing wording.
- **Current `frontend/` folder**: empty — these four documents define the contract for what gets built there.
