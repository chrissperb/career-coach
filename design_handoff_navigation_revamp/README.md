# Handoff: Career Coach — Navigation Revamp + Design System

## Overview
This package hands off the **renewed Career Coach design system** and a **navigation/UX revamp** for the candidate + recruiter experience. It covers a fresh, tokens-first visual baseline (warm "coaching-desk" palette, dark-default) plus a reworked navigation model that:

- Starts every session at a **"Choose your journey"** landing that routes the three personas.
- Keeps personas 1–2 (candidate) in **one continuous workflow** with the **signature top-right job picker** preserved exactly.
- Replaces the separate **"+ New Analysis" tab** with a **pop-up modal** + a **storytelling loading screen**.
- Moves the **Résumé + Website builders into their own "Builder" module** (no "apply" tracking).
- Gives the **Recruiter** persona its own sticky workspace (the paid tier); candidates never see it.
- **Removes the bring-your-own-key settings page** in favor of **Sign in to sync** (Google + Apple only).
- **Preserves every signature graphic element as-is**: post-it assessment cards, the match score ring, the manila "Special Delivery" Prep Package, Question Cue Cards, Pinned items, the Interview Rolodex, and the floating **Coach's Lamp**.

## About the design files
The files in this bundle are **design references created in HTML/React-in-the-browser** — prototypes that show the intended look and behavior. They are **not production code to copy verbatim**. Your task is to **recreate these designs in the existing Career Coach codebase** (`app/` — React 18 + Vite + Tailwind, token-driven) using its established patterns, then wire the new navigation. The good news: that codebase is **already token-driven**, so most of the visual revamp lands as a **token swap** plus targeted nav/component work (see *Integration seam*).

Two things in `prototype/` are reference-only:
- `prototype/*.jsx` register components on `window` and read primitives from a compiled `window.CareerCoach20_a155a5` bundle. Treat the JSX as **behavioral/visual spec**, not modules to import. The real, importable React sources for the primitives are in `design-system/components/`.
- `prototype/index.html` references `../../_ds_bundle.js` and `../../styles.css`; those resolve only inside the full design-system project. To see it live, open it there. For implementation, read the source.

> **Note — source files are suffixed `.txt`** (e.g. `Landing.jsx.txt`, `core.card.html.txt`, `Button.d.ts.txt`) so this reference package stays inert inside the design tool. **Strip the trailing `.txt`** to restore the real `.jsx` / `.html` / `.d.ts` files before using them. Token CSS, assets, and Markdown are unchanged.

## Fidelity
**High-fidelity.** Colors, typography, spacing, radii, shadows, and interactions are final. Recreate the UI pixel-accurately using the codebase's existing libraries (Tailwind + the CSS custom properties + lucide-react). Exact values are in *Design Tokens* below and in `design-system/tokens/`.

---

## Integration seam (where this lands in `app/`)
From the project's own `design/CURRENT_STATE.md`:

| Layer | File | Change |
|---|---|---|
| **CSS variables (source of truth)** | `app/src/index.css` `:root` + `.dark` | Swap to the values in `design-system/tokens/colors.css`. Role names are **unchanged** (`--bg-page`, `--bg-card`→`--surface-card`*, `--text-primary`, `--accent`, …) so most of the app reflows from this edit alone. *(\*see Token mapping note.)* |
| **Tailwind palette** | `app/tailwind.config.js` | Keep `paper.*` + `font-handwriting` (Caveat). **Retire the cool `surface.*` navy** — warm-only is the rule now; replace remaining `surface-*`/`slate-*` utilities in the Pro builder sub-panels with tokens. |
| **Nav shell** | `app/src/App.jsx` | Rework per *Navigation spec*: remove the New-Analysis tab, add the landing entry + journey routing, add the "+ New analysis" trigger, move Builder to its own module, gate Recruiter to the recruiter journey. |
| **Controls** | `app/src/components/GenieMenu.jsx` (Coach's Lamp) | Keep as-is, but the account/settings puck now opens **Sign in to sync** (Google + Apple) instead of the BYO-key settings. |
| **Settings** | `app/src/settings.jsx`, `Settings.jsx` | Remove the BYO-key/provider/model UI. Keep only account + sync. |

### Token mapping note
The design system renames two roles for clarity; map them on the swap:
- `--bg-card` → **`--surface-card`**
- `--bg-input` → **`--surface-input`**
- `--bg-tint` → **`--surface-tint`** (and `--border-tint`, `--text-tint` unchanged)

Everything else (`--bg-page`, `--bg-page-dot`, `--text-primary/secondary/muted`, `--track`, `--bg-header*`, `--border-header`, `--text-header-muted`, `--accent`, `--accent-hover`, `--accent-contrast`, scrollbars) keeps the **same names and the same hex values** as the shipped app — this revamp deliberately conserves the iconic warm palette. You may keep the old names as aliases if a global rename is risky.

---

## Navigation spec

### 0. Entry — Journey Landing (NEW)
- Route: app root when unauthenticated / first run. Reference: `prototype/Landing.jsx`, and the standalone `ui_kits/landing/` in the design system.
- Three journey cards (post-it colour strip + persona icon + tier badge + feature list + CTA), at a slight rest tilt, lifting/straightening on hover.
- Routing on CTA:
  - **"The Comeback"** (persona 1) → Candidate app, **initial tab = Builder**.
  - **"The Job Search"** (persona 2) → Candidate app, **initial tab = Analysis**.
  - **"The Recruiter"** (persona 3, **Pro**) → Recruiter workspace.
- A "pay it forward" band states: free candidate tools, donate after landing the job; the only paywall is Recruiter Mode.
- **Stickiness:** once a journey is chosen the user stays in that space. **Candidates never see the recruiter option** in-app.

### 1. Candidate app shell
- **Header (always dark), preserved structure:** brand (`CC` tile + Caveat wordmark) · **tab rail** · **"+ New analysis" trigger** · **job picker (top-right)**.
- **Tabs (no New-Analysis tab):** `Analysis` · `Interview Prep` · `Builder`. Active tab = solid amber pill `#fbbf24` on `#2c1f14`.
- **Job picker — keep EXACTLY as the shipped `AnalysisPicker.jsx`:** company logo + title + `candidate · company` + colour-coded score chip + chevron; dropdown ranks all analyses **best-fit first** with a check on the active one. This is a signature element — do not redesign. Reference: `prototype/JobPicker.jsx` mirrors it.
- **Coach's Lamp:** unchanged floating control wheel (theme, language, companion, tour, sign-in/sync). Reference: `design-system/components/navigation/CoachLamp.jsx`.

### 2. "+ New analysis" — pop-up modal (NEW; replaces the tab)
Reference: `prototype/NewAnalysisModal.jsx`.
- Triggered by the **"+ New analysis"** header button (amber pill) and by "New analysis" affordances elsewhere (sample banner, Interview Prep sidebar footer). It is a **modal overlay** — the user never feels routed away.
- **No paste textarea. No candidate-name field.**
- **Job description:** two capture options — **Upload PDF** and **From URL** (fetch). Once captured, the input is **replaced by a "captured" source chip** (icon + filename/URL + green "✓ Captured" + clear button). Same fetch behaviors as today; just no text box.
- **Choose a résumé:** the saved-résumé picker as today (cards, "Saved" badge) **plus** Upload PDF / From URL. Once chosen, shows the same captured chip. (No résumé text box.)
- **Run analysis** is enabled only when both a JD and a résumé are captured.

### 3. Storytelling loading screen (NEW)
Reference: `RunningStory` in `prototype/NewAnalysisModal.jsx`.
- On "Run analysis", a **full-screen, landing-themed** loader (warm dot-grid surface, Caveat headlines) advances through beats: *Reading the job description… → Matching your experience… → Scoring the fit… → Pinning it to the board…* then *"Your analysis is ready"*, then opens the new analysis on the Analysis tab.
- A circular icon badge pops per beat (`cubic-bezier(0.34,1.56,0.64,1)`); a row of step dots fills with `--accent`. Replace the timed beats with **real backend progress** when wiring (the analyze call), keeping the same copy and visuals.

### 4. Analysis → Interview Prep handoff (NEW affordance)
- The Analysis summary card ends with a dashed-top row: a Caveat aside + a **"Prep for this interview →"** button that switches to the Interview Prep tab for the **same job context** (the picker selection persists), so moving feels like a next step, not a tab jump.

### 5. Interview Prep — keep all graphics, route cleanly
Reference: `prototype/InterviewPrepScreen.jsx` + the **preserved overlays** below.
- Sidebar: **Question Cue Cards**, **Live Interview Mode**, **Interview Tracker** (rolodex), **Upskilling** (Expert badge), Quick-Start starters, and a **"+ New analysis"** footer that opens the modal.
- Main panel: the manila **Prep Package** card → opens the dossier overlay; "Or run a mock interview" starters; chat input with mic + send.

### 6. Builder — its own module (MOVED)
Reference: `prototype/BuilderScreen.jsx`.
- A standalone module (its own tab), **not** a per-role "apply" stage. Left rail switches **Résumé Builder ↔ Website Builder** + saved résumés.
- **Preserve the configure-options + live-preview identity** of the shipped builders: Layout (Designed / ATS-clean), Length (1 / 2 pages), Tailoring (General / Tailor to this role), Background color, Photo, Starting block — with the live document preview on the right. This is a heavy identity element; keep the interaction model, restyle within tokens.
- These surfaces are **output-constrained** ("skin within constraints"): Résumé = selectable-text PDF via print CSS; Website = generated standalone HTML; both keep their format rules.

### 7. Recruiter workspace (persona 3 — Pro, sticky)
Reference: `prototype/RecruiterApp.jsx`.
- Its own dark header with a **"Recruiter" badge** and a **top-right role picker** mirroring the candidate job picker (switches client roles).
- Body: the selected role's **candidate pipeline ranked by fit** (rank, avatar, name, match bar + %, status chip, "Work as →" to act on a candidate's behalf — which drops into that candidate's workflow with a "working on behalf of" banner).
- This is the **only paywall** (Pro). Gate it behind the existing billing infra (`pro_users`, `Upgrade.jsx`, the `App.proAction` gate), repointed from candidate tools to Recruiter Mode.

### 8. Sign in to sync (replaces BYO-key)
Reference: `prototype/SignIn.jsx`.
- Modal: brand mark + "Sync across devices" (Caveat) + copy ("Free — no API key needed") + **Continue with Google** (white) and **Continue with Apple** (black) buttons + terms line.
- Remove all provider/model/API-key UI. The Coach's Lamp account puck and the sample/"sign in" banners open this modal.

---

## Preserved AS-IS (do not redesign — recreate faithfully)
These are the brand's signature elements. Match the shipped components 1:1; only the surrounding navigation changes.

- **Post-it assessment cards** — `app/src/components/AssessmentCard.jsx`. Near-square (3px radius), deterministic hand tilt, 7px adhesive colour strip, stamped category label, "From your resume" evidence, editable 5-dot score, handwritten lined "your notes". Categories: responsibility=yellow, required=purple, preferred=green, role-specific=blue. (Design-system equivalent: `components/brand/PostitCard.jsx`.)
- **Match score ring** — `app/src/components/ScoreGauge.jsx`. ≥90 green `#16a34a` · ≥70 blue `#2563eb` · ≥50 amber `#d97706` · else red `#dc2626`. Caveat "match" sub-label. (Equivalent: `components/brand/ScoreGauge.jsx`.)
- **Prep Package** — `app/src/components/PrepPackage.jsx`. Manila folder that opens on hover, distressed red "Special Delivery" / "Interview Dossier" rubber stamp, textured paper dossier with `@media print` isolation (`#prep-paper`). (Equivalents: `components/brand/ManilaCard.jsx`, `StampLabel.jsx`; dossier in `prototype/PrepPackageOverlay.jsx`.)
- **Question Cue Cards** — `app/src/components/InterviewPrepView.jsx` `FullscreenCueCards`. Fullscreen overlay; **All / 📌 Pinned** filter with counts; category-themed sticky notes (Success&Impact=yellow, Role&Environment=green, Team&Culture=purple, Role-Specific=blue), Caveat question text, a **Pin** toggle (filled when pinned). (Reference recreation: `prototype/CueCards.jsx`.)
- **Pinned items** — the pin state on cue cards drives the Pinned filter; keep behavior identical.
- **Interview Rolodex / Tracker** — `app/src/components/InterviewRolodex.jsx`. Fullscreen; a **stack of cards** with faux backs peeking; the active card **flips on browse** (`rotateX` keyframe, `transform-origin: top center`, `backface-visibility: hidden`); photo-left / details-right (company logo, title, date, duration, candidate, end client, panel links, transcript toggle, delete); prev/next nav. (Reference recreation: `prototype/Rolodex.jsx`.)
  > Prototype caveat: the recreated rolodex card can read blank mid-flip in a screenshot because the entrance flip is playing — implement the flip exactly as the shipped component (it settles to `rotateX(0)`, opacity 1) and it renders fine; do not copy any "blank" state.
- **Coach's Lamp (genie menu)** — `app/src/components/GenieMenu.jsx` + the `.genie-*` CSS in `index.css`. The floating brass lamp → radial control-wheel. Untouched (only the puck's target changes to Sign-in).

---

## Interactions & behavior
- **Hover:** amber buttons brighten to `--accent-hover`; ghost items pick up a faint `--surface-tint`; post-its lift (`--shadow-postit-hover`); journey cards lift + straighten; the lamp scales 1.08 and glows; lamp pucks reveal a label ribbon.
- **Active/pressed:** active nav tab = solid amber pill; score dots scale on hover when interactive; lamp scales on open.
- **Focus:** 2px `--accent-hover` outline, 2px offset, app-wide.
- **Motion:** theme/colour fades `0.25s ease`; signature interactions use overshoot `cubic-bezier(0.34,1.56,0.64,1)` (lamp open, pucks fan with staggered delays, coachmark/loader pop); rolodex `rotateX` flip ~0.4s; language flag `rotateY` flip; cue-card entrance fade. Respect `prefers-reduced-motion`.
- **Modals:** Esc + click-outside close (New Analysis closes on Esc only in its form view, not while running; the loader runs to completion then routes).
- **Responsive:** header nav becomes a horizontally-scrollable strip on mobile (~390px); sidebar views (Interview Prep, Builder, Recruiter) stack. Every primary view must cover **light + dark, EN + PT-BR** (Portuguese runs 20–30% longer — don't break on overflow), and **empty / loading / error** states.

## State management
- `route`: `landing | candidate | recruiter` (journey selection; sticky).
- `initialTab` for candidate: `analysis | builder` (set by journey).
- Candidate `tab`: `analysis | prep | builder`.
- `activeAnalysisId` / `jobId`: drives the job picker + all per-job screens (Analysis, Prep, Builder). Switching the picker re-renders all three in the new job context.
- Overlays (booleans): `newAnalysisOpen`, `prepPackageOpen`, `cueCardsOpen`, `rolodexOpen`, `signInOpen`.
- New Analysis modal local state: `jd` (`{kind:'pdf'|'url', label}` | null), `resume` (same), URL-entry sub-mode. "Run" → loading beats → on complete, create/select the analysis and route to the Analysis tab.
- `signedIn`: toggles the lamp sync puck label/active state.
- Cue cards: `pins: string[]` (question text); filter `all | pinned`.
- Data fetching to wire: JD/résumé capture (PDF parse, URL fetch), the analyze call (drives the real loader progress), saved résumés list, interviews list (rolodex), recruiter pipelines.

## Design tokens
Full source: `design-system/tokens/`. Key values (light / dark):

**Surfaces** — `--bg-page` #e2d9cc / #1c1410 · `--bg-page-dot` #c8bfb2 / #251a12 · `--surface-card` #fffdf7 / #2d1f16 · `--surface-input` #fafaf5 / #231812 · `--surface-tint` #fef9ec / #2d1e00 · `--track` #d6cfc4 / #4a3528.
**Header (always dark)** — `--bg-header` #2c1f14 / #120c08 · `--bg-header-nav` #1c1209 / #0e0906 · `--border-header` #4a3020 / #3d2510 · `--text-header-muted` #c89a64 / #c69256.
**Text** — `--text-primary` #2c1f14 / #f0e4d0 · `--text-secondary` #8c7556 / #c09a70 · `--text-muted` #b8a07c / #7a6050.
**Accent** — `--accent` #d97706 / #f59e0b · `--accent-hover` #f59e0b / #fbbf24 · `--accent-contrast` #fffdf7 / #1c1410. Fixed brand/active amber: **#fbbf24** on **#2c1f14**.
**Data hues (thresholds)** — green #16a34a (≥90/Exceptional) · blue #2563eb (≥70/Strong) · amber #d97706 (≥50/Partial) · red #dc2626 (<50/Gap).
**Post-it tints** — yellow #fefce8/strip #fbbf24 · green #f0fdf4/#4ade80 · purple #fdf4ff/#c084fc · blue #eff6ff/#60a5fa.
**Type** — display **Caveat** (`--font-display`); body system stack (`--font-body`); **root 17px**. Sizes: display 18/24/28/34; body 12.75/14.9/17/19/23.
**Radii** — post-it 3 · sm 6 · md 8 · lg 12 · xl 16 · full. **Shadows** — card, post-it (`2px 5px 12px rgba(0,0,0,.14)`) + hover, folder (`0 12px 30px rgba(0,0,0,.38)`), lamp glow (`0 10px 26px rgba(251,191,36,.32)`). **Spacing** — 4/8/13/17/25/34/51/68. **Motion** — fast .15s / base .25s / slow .42s; ease-out `cubic-bezier(.22,1,.36,1)`; settle `cubic-bezier(.34,1.56,.64,1)`.

## Assets
- **CC brand tile / favicon** — `design-system/assets/favicon.svg` (amber rounded square, "CC"). In-app the wordmark + tile use **Caveat**.
- **Icons** — [Lucide](https://lucide.dev) (the app already uses `lucide-react`). The design system inlines a curated subset (`design-system/components/core/Icon.jsx`); in the real app keep using `lucide-react`.
- **Caveat** — Google Fonts (`@import` in `design-system/tokens/fonts.css`); the app loads it via `<link>` in `index.html`. Consider self-hosting for offline/production.
- Bespoke SVGs (reuse, don't redraw): the brass **oil-lamp** (`GenieMenu.jsx` / `CoachLamp.jsx`), the **manila clasp envelope** and **distressed stamp** (`PrepPackage.jsx` / `ManilaCard.jsx` / `StampLabel.jsx`).

## Files in this bundle
- `design-system/tokens/` — `colors.css`, `typography.css`, `spacing.css`, `base.css`, `fonts.css` (+ `styles.css` entry).
- `design-system/components/` — the reusable React primitives (`core/`, `brand/`, `navigation/`) with `.d.ts` + `.prompt.md` each.
- `prototype/` — the revamped click-through (`index.html` + `Landing`, `JobPicker`, `AnalysisScreen`, `InterviewPrepScreen`, `BuilderScreen`, `RecruiterApp`, `NewAnalysisModal`, `CueCards`, `Rolodex`, `SignIn`, `PrepPackageOverlay`, `seed.jsx`).
- `design-system/assets/favicon.svg`.

## Files to touch in the target repo (`app/`)
`src/index.css` (token swap + keep `.genie-*`), `tailwind.config.js` (retire `surface.*`), `src/App.jsx` (nav model), `src/components/GenieMenu.jsx` (sign-in puck), `src/components/AnalysisPicker.jsx` (keep), `src/settings.jsx` + `src/components/Settings.jsx` (drop BYO-key), and the builder sub-panels (`ResumeBuilder.jsx`, `WebsiteBuilder.jsx`, `RecruiterMode.jsx`) for the warm-token retint + module move. Preserve `AssessmentCard.jsx`, `ScoreGauge.jsx`, `PrepPackage.jsx`, `InterviewPrepView.jsx` (cue cards), `InterviewRolodex.jsx`.

> Source product: https://fefoabreu.me/career-coach/ · repo: https://github.com/fefoabreu/career-coach
