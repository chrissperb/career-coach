# Career Coach — Current-State Design Inventory

Reference snapshot of the **shipped** UI as of the v6 tightening passes, prepared as the "before" for a full design-system revamp. Hand the new system back against this and the rebuild is close to a token swap.

- **Live:** https://fefoabreu.me/career-coach
- **Stack:** React 18 + Vite + Tailwind. Frontend in `app/`. Dark mode is the **default**; light is opt-out. Bilingual **EN + PT-BR**.
- **Screenshots:** `./current-state/` — see the index at the bottom.

---

## 1. Where styling lives (the integration seam)

The app is already **token-driven**, which is the whole reason a revamp can land cleanly:

| Layer | File | What's in it |
|---|---|---|
| **CSS variables** (source of truth) | `app/src/index.css` `:root` + `.dark` | every semantic color role, light + dark |
| **Tailwind palette** | `app/tailwind.config.js` | `surface.*` (legacy cool), `paper.*` (warm), `font-handwriting` |
| **Base + components** | `app/src/index.css` `@layer` | `html{font-size:17px}`, focus ring, scrollbars, `.btn-primary`, post-it/animation classes |

**Most components read the CSS variables via inline `style={{ color:'var(--text-primary)' }}`.** A few legacy spots still use Tailwind `surface-*`/`slate-*` utilities (Pro tool sub-panels — Résumé/Website/Recruiter builders — were not retinted; everything else now uses tokens).

> **Build contract:** if the new system delivers **hex values mapped to these same role names** (light + dark), the swap is mostly editing one `:root`/`.dark` block. A differently-named structure means a translation pass.

---

## 2. Design tokens — current values

### Color roles (`index.css`)

| Role / variable | Light | Dark |
|---|---|---|
| `--bg-page` (app bg, has a dot-grid) | `#e2d9cc` | `#1c1410` |
| `--bg-page-dot` (radial dot) | `#c8bfb2` | `#251a12` |
| `--bg-card` | `#fffdf7` | `#2d1f16` |
| `--border-card` | `#e6d9c2` | `#3d2b1f` |
| `--bg-input` | `#fafaf5` | `#231812` |
| `--border-input` | `#e0d5c1` | `#4a3020` |
| `--text-primary` | `#2c1f14` | `#f0e4d0` |
| `--text-secondary` | `#8c7556` | `#c09a70` |
| `--text-muted` | `#b8a07c` | `#7a6050` |
| `--bg-tint` (callout fill) | `#fef9ec` | `#2d1e00` |
| `--border-tint` | `#fde68a` | `#7c3d10` |
| `--text-tint` | `#5c3d20` | `#e6b870` |
| `--track` (bars, dots) | `#d6cfc4` | `#4a3528` |
| `--bg-header` | `#2c1f14` | `#120c08` |
| `--bg-header-nav` | `#1c1209` | `#0e0906` |
| `--border-header` | `#4a3020` | `#3d2510` |
| `--text-header-muted` | `#c89a64` | `#c69256` |
| `--accent` (CTA / active / focus) | `#d97706` | `#f59e0b` |
| `--accent-hover` | `#f59e0b` | `#fbbf24` |
| `--accent-contrast` (text on accent) | `#fffdf7` | `#1c1410` |

The header is intentionally **always dark** (warm near-black) in both themes; only the body flips. The active nav pill + brand "CC" tile use a fixed `#fbbf24` / `#2c1f14`.

### Tailwind palette (`tailwind.config.js`)
- **`paper.*`** (warm parchment): `50 #fefdf9 · 100 #faf6ee · 200 #f2ead8 · 300 #e6d9c2 · 400 #d4c3a0 · 500 #b8a07c · 600 #8c7556`
- **`surface.*`** (legacy cool — being retired): `950 #0a0d14 · 900 #0f1422 · 800 #161c2e · 700 #1e2740 · 600 #263350`. **A revamp should plan to eliminate these**; cool navy in a warm app is the main inconsistency we've been removing.

---

## 3. Typography

| Role | Family | Notes |
|---|---|---|
| **Display / brand / accents** | **Caveat** (handwriting, Google Font) | wordmark, section titles, scores, "match", playful labels |
| **Body / UI** | system stack: `-apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif` | all running text, inputs, buttons |

- **Base size:** `html { font-size: 17px }` — every Tailwind `text-*`/spacing rem scales off this. A new type scale must account for the 17px root (not 16px).
- Caveat is used at large sizes (24–34px titles, 27px post-it questions, 96% score) and small handwritten flourishes (char counts, "items", tips).
- **Identity risk:** Caveat *is* a big part of the personality. If the revamp changes the display face, that's the single largest perceived change.

---

## 4. Semantic color systems (keep meaning, restyle freely)

These encode data, not decoration — preserve the **thresholds/meaning** even if the hues change.

- **Score gauge** (`ScoreGauge.jsx` `gaugeColor`): ≥90 `#16a34a` green · ≥70 `#2563eb` blue · ≥50 `#d97706` amber · else `#dc2626` red.
- **Fit verdict chip** (`AnalysisView.jsx` `getVerdict`): ≥85 Exceptional (green) · ≥70 Strong (blue) · ≥50 Partial (amber) · else Limited (red).
- **Score bands** (`Upskilling.jsx` `scoreBand`): <70 "Upskilling" · 70–84 "Growth" · ≥85 "Expert". Drives the Interview-Prep CTA color (amber/green/grey).
- **Question post-it themes** (`InterviewPrepView.jsx`, fixed light "sticky note" colors): Success&Impact = yellow `#fefce8`, Role&Environment = green `#f0fdf4`, Team&Culture = purple `#fdf4ff`, Role-Specific = blue `#eff6ff`.

---

## 5. Signature elements — protect vs. in-play (DECIDE EACH)

The distinctiveness lives in these. A "full revamp" can erase them by accident — name each one's fate deliberately:

| Element | Where | Note |
|---|---|---|
| **Caveat handwritten wordmark + "CC" tile** | header | strongest brand cue |
| **Paper + dot-grid "coaching desk" world** | global bg | the core metaphor |
| **Score ring (gauge)** | Analysis, Prep | shared across screens |
| **Post-it assessment cards** | Analysis | the signature data card |
| **Manila "SPECIAL DELIVERY" Prep Package** | Interview Prep | custom envelope + distressed stamp |
| **The Coach's Lamp (genie menu)** | global, right edge | floating radial control wheel — **owner has twice flagged this as precious**; do not retire without an explicit call |
| **Question cue cards (sticky notes)** | Interview Prep | colored by category |

---

## 6. Surfaces & states the design MUST cover

Mockups forget these and the build then re-derives them. Each primary view needs:

- **Light AND dark** (dark is default).
- **EN + PT-BR** — Portuguese strings run ~20–30% longer; layouts must not break on overflow.
- **Empty / loading / error** states (e.g. "No questions yet", spinners, "Backend error / Try again").
- **Sample / watermark** state — first run loads a seeded sample analysis with a dismissible banner + faint "SAMPLE" stamp.
- **Mobile** (≈390px) — header nav becomes a scrollable strip; sidebar-views (Interview Prep, Pro) stack.
- **First-run tour** coachmarks + optional **Companion** mode coachmarks.

---

## 7. Constraint-bound surfaces (style within the format, not free canvas)

These are output-driven and can't take arbitrary design:
- **Résumé Builder** → selectable-text **PDF via browser print CSS** (1–2 page enforced, auto-fit zoom).
- **Website Builder** → generates **standalone HTML** (themed templates + a "bespoke" AI-designed mode).
- **Prep Package dossier** → textured **letterhead paper** with `@media print` isolation.

Flag these to the design as "skin within constraints."

---

## 8. Primary navigation model (today)

Header: **brand** · 4 tabs (`Analysis · Interview Prep · + New Analysis · Pro`) · **job picker** (right). Global controls (theme, language, companion, tour, sign-in/sync, settings) live in the floating **Coach's Lamp**, not the header. Interview Prep and Pro are **sidebar + main-panel** layouts; Analysis and New Analysis are single-column max-width.

If the revamp rethinks nav, the open questions are: keep controls in the lamp vs. a header account cluster, and whether the job picker stays top-right.

---

## 9. Screenshot index (`./current-state/`)

**Primary views** (each: `-dark`, `-light`, `-mobile`):
- `analysis-*` — match dashboard: score ring, fit verdict, exec summary, stat bars, filters, post-it cards
- `interview-*` — sidebar (cue cards / Live Interview / Upskilling / starters) + chat; questions carousel; Prep Package card
- `new-*` — New Analysis form: model status, candidate, JD + résumé inputs (+ `new-mobile-light`)
- `pro-*` — Pro tools landing + sidebar (Résumé / Website / Recruiter)

**States** (dark desktop):
- `state-genie-open` — the Coach's Lamp fanned open (pucks on the right edge)
- `state-settings-modal` — provider/model/key + sync
- `state-tour-step1` — first-run coachmark
- `state-cue-cards` — fullscreen cue-cards overlay (empty state)
- `state-prep-package` — "who are you interviewing with" modal
- `state-pro-resume-builder` — Résumé Builder panel (still on legacy palette)
- `state-analysis-card-expanded` — assessment card grid (inline talking-point expansion is a live interaction)

> Note: AI-generated content (interview questions, generated résumé/site, dossier text) shows empty/error in these captures because they were taken without a model backend — the chrome and layout are accurate; the generated content is not.

---

## 10. Recommended build order (when the new system lands)

1. **Tokens first** — swap the `:root`/`.dark` variable block + Tailwind palette; retire `surface.*`. Most of the app reflows from this alone.
2. **Nav shell** — header, tabs, lamp/controls, job picker.
3. **Per view** — Analysis → Interview Prep → New Analysis → Pro, each across light/dark/mobile/EN-PT.
4. **Legacy stragglers** — retint the Pro builder sub-panels (Résumé/Website/Recruiter) that still use `surface/slate`.
5. Land as a branch; diff against this baseline.
