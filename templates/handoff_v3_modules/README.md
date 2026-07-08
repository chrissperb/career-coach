# Handoff: Recruiter Mode (Enterprise) · The Engine Room · Classifieds

## Overview
Three **additive** modules for the existing CareerCoach production app (https://github.com/fefoabreu/career-coach · live at https://fefoabreu.me/career-coach/):

1. **Recruiter Mode (Enterprise)** — the paid firm workspace: a firm-first login, then Pipeline / Talent Pool / Bullseye hubs, per-role Dossier, and a co-branded "send prep to candidate" flow.
2. **The Engine Room** — a public, read-only transparency dashboard (the pay-it-forward "open books"), reached from a peeling lip in the landing's bottom-left corner.
3. **Classifieds / Classificados** — newspaper-style job discovery: résumé-matched jobs you circle with a red marker, then run through analysis. Opens from a Coach's Lamp puck.

## ⚠️ Scope guard — read first
**Implement ONLY these three modules. Touch nothing else.** The production app has sophisticated, tailored experiences (candidate workflow, analysis board, prep package, cue cards, hot seat, rolodex, builders, genie lamp, job picker, pay-it-forward, landing zone cork board, The Post, i18n, sync). This handoff must NOT modify, restyle, or "improve" any of them. Every integration point below is additive: a new route/view, a new landing-corner lip, one new Coach's Lamp puck. If a feature seems to need edits beyond the listed integration points, **stop and ask.**

## About the design files
`reference/*.jsx` are **design references** created in HTML/JSX prototyping — they show intended look and behavior, not production code. Recreate them in the repo's environment (React 18 + Vite + Tailwind, dark-mode-by-class, `lucide-react`, EN/PT-BR via the existing i18n layer). All copy goes through i18n (PT-BR runs ~25% longer; **"Classifieds" → "Classificados"**). Colors/spacing/motion values are final unless under Open items. Data for every module arrives as **one pre-aggregated, public-safe / firm-scoped JSON payload** — shapes are in `reference/seed.jsx` (`firms`, `pool`, `pipeline`, `stageOrder`, `engine`, `classifieds`).

---

## Module 1 — Recruiter Mode (Enterprise)
The distinct paid space reached from the landing's **"I place candidates"** journey. Files: `RecruiterLogin.jsx`, `RecruiterApp.jsx`, `RecruiterDossier.jsx`, `RecruiterSend.jsx`, `RecruiterAdd.jsx`.

**Login gate** (`RecruiterLogin.jsx`) — mirrors the candidate sync card. Firm-first: two branded company cards (**Applyi Consultoria** 🇧🇷 / **Steps Talent** 🇺🇸) → pick one → firm password → the firm's workspace. **Once upon ♻️** is invite-only via an "access code" field. Passwords (demo): `@Applyi-Tati`, `@Steps-Sunny`, `@Onceupon`. On auth, the chosen firm brands the workspace (header co-brand "Career Coach × {firm}", logo, seats, plan). *In production, wire real per-firm auth + seats; the passwords here are placeholders.*

**Workspace** (`RecruiterApp.jsx`) — firm-branded header with a **Pipeline · Talent Pool · Bullseye** nav.
- **The Pipeline** — the openings in the firm's book of business (add a JD like a candidate does, via the rolling "+"). Cards: client logo, stage chip (Sourcing→Screening→Submitted→Interviewing→Offer), fee, days open, top-of-bench candidate, buttons to open the Dossier or match the bench.
- **The Talent Pool** — represented candidates. Cards: best fit, prep status, "Work as" + "Send prep".
- **The Bullseye** — a candidate×role **match matrix** (best-in-column marked 🎯); click a role header to focus its ranked bench beside a **Role Model** panel.
- **Rolling "+"** buttons ("Add opening" / "Add candidate") reuse the production header "+" pattern (circular, label unrolls on hover, "+" spins).

**The Dossier** (`RecruiterDossier.jsx`) — the recruiter-side prep editor per opening: hiring manager, interview panel (name/LinkedIn + role), end client, **Role Model** (LinkedIn of who's in the seat + "what great looks like" notes), and private **Intangibles** (the read beyond the JD — the precise-pitch angle). Panel / end client / Role Model flow into the candidate's Prep Package; Intangibles stay private to the firm.

**Send prep** (`RecruiterSend.jsx`) — co-branded "{firm} × CC": shows what's pulled from the Dossier, a **grant-full-platform-access** toggle (send a package AND grant access), a recruiter note, then a confirmation ("powered by {firm}").

**Add flow** (`RecruiterAdd.jsx`) — **the same capture UX as the candidate's New-analysis modal** (Upload PDF / From URL, no text box), triggered for either a new opening (JD) or new candidate (résumé), with an optional "match now against…" multi-select. Running it plays the same storytelling loader — then **delivers to the Bullseye** (not a candidate match board). Recreate the candidate modal's look; reuse the shared storytelling loader.

## Module 2 — The Engine Room (`EngineRoom.jsx`)
A public, read-only transparency dashboard. Payload: `seed.jsx → engine` (visitors, work totals + daily series, tank, donations). "Living, not live": header shows `as of {updatedAt}` with a soft pulse; refresh cadence ~45 min server-side (no live ticks). **Design loading + empty states for every tile** (shimmer skeletons; the reference has a `loading` prop).

Sections:
1. **The Tank (hero)** — a brass genie-lamp **fuel gauge** whose fill = remaining founder API credit; big "$X of $Y still in the tank" readout, an honest "estimated" label, and states healthy / low / critical / refilled (driven by remaining/funded ratio + lastRefill). A flame flickers when healthy.
2. **Who's visiting** — count-up visitors today/this week, top-country bars with flags, referrer chips (LinkedIn/WhatsApp/Direct/Search), device split bar.
3. **What the engine's doing** — four odometer tallies (analyses/résumés/websites/interviews) counting up, a workshop-style daily bar series since Mar 9 2026, a "🔥 N M tokens burned" note.
4. **The fuel that came back** — donations as tilted, pinned notes on a **cork panel** (visually rhymes with the Landing Zone). Warm empty state: "the tank remembers who filled it."

**Integration:** a new full-page view + a **peeling lip in the landing's bottom-LEFT corner** (mirror of the Landing Zone lip, bottom-right) — drag/click to open. The revealed surface is the **green "in the tank" lamp** (brass lamp with a green fuel belly on deep-green). See `Landing.jsx → EngineLip`. All numbers are public/pre-aggregated — **no per-user data ever reaches this page.**

## Module 3 — Classifieds / Classificados (`Classifieds.jsx`)
Newspaper-style job discovery. Payload: `seed.jsx → classifieds` (jobs matched to the candidate's résumé skills; each has a hidden `score` used only for ordering/analysis, **never shown** on the ad). Blackletter masthead ("The Classifieds"), grainy newsprint texture, jobs laid out as **column ads**. Tap an ad to **circle it in red marker** — the ellipse draws on with a "woosh" (stroke-dashoffset sweep) + a "✓ circled" scrawl. An action tray tallies circled ads; **"Analyze N circled"** (amber, matching the "+ New analysis" button) or "Run all" kicks off the shared storytelling loader → lands on Job Match results.

**Integration:** opens from a new **Coach's Lamp puck** ("Classifieds", file-text glyph), **candidate route only**. Circled jobs run through the same analysis pipeline as a normal candidate analysis (reuse it); this phase lands the user on the existing Job Match results after the loader. *Optional (see Open items): make each circled job its own analysis in the job picker.*

---

## Interactions & tokens (all three)
- Overlays/modals: Esc + scrim-click close; card click stops propagation. Focus: 2px amber outline, offset 2px.
- Motion: pops/settles `cubic-bezier(0.34,1.56,0.64,1)`; slides/peels `cubic-bezier(0.22,1,0.36,1)`; count-ups ease-out cubic. Respect `prefers-reduced-motion`.
- New keyframes used: `cc-shimmer`, `cc-pulse` (Engine Room), `cl-woosh` (Classifieds circle). Reuse the warm palette; feature-specific hexes are inline in the reference files.
- Responsive: Engine Room and Classifieds are shared on phones — verify single-column reflow.

## State
New state only: recruiter route + auth/firm + hub view + dossier/send/add modals; engine open flag; classifieds open flag + circled ids + run/loader. No new global stores beyond the three JSON payloads. Recruiter data is firm-scoped; Engine Room data is public.

## Open items
1. **Firm logos/colors** are tasteful approximations (Applyi indigo wordmark, Steps Talent navy/sky, Once upon ♻️ green) — swap for the firms' real SVG logos + brand palettes.
2. **Recruiter auth/seats/billing** — the Enterprise paywall itself is out of scope this phase (workspace + firm branding only); passwords are placeholders.
3. **Classifieds → analysis** — v1 runs circled jobs into the existing Job Match; optionally spin each circled job into its own analysis in the picker.
4. **Engine Room data pipeline** — the ~45-min aggregation job + public JSON endpoint is backend work; this is the front-end that consumes it.

## Files
`reference/`: `RecruiterLogin.jsx` · `RecruiterApp.jsx` · `RecruiterDossier.jsx` · `RecruiterSend.jsx` · `RecruiterAdd.jsx` · `EngineRoom.jsx` · `Classifieds.jsx` · `Landing.jsx` (only `EngineLip` + `EngineLip`/`NewspaperLip` corner-lip patterns are in scope) · `seed.jsx` (payload shapes: `firms`, `pool`, `pipeline`, `stageOrder`, `engine`, `classifieds`).
