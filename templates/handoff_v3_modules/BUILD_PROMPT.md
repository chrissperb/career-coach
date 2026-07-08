# Prompt for Claude Code (paste into your terminal session)

> Unzip `handoff_v3_modules.zip` into the repo root first. Adjust the path if you drop it elsewhere.

---

I'm adding three features to this repo (React 18 + Vite + Tailwind, dark-mode-by-class, lucide-react, EN/PT-BR i18n). Read `handoff_v3_modules/README.md` end to end first — it is the spec, and its **Scope guard** section is binding.

CRITICAL GROUND RULES:
- Implement ONLY the three modules in the README: (1) Recruiter Mode (Enterprise), (2) The Engine Room, (3) Classifieds / Classificados.
- DO NOT modify, restyle, refactor, or "improve" ANY existing experience — candidate workflow, analysis board, prep package, cue cards, hot seat, rolodex, builders, genie lamp behavior, job picker, pay-it-forward, landing zone cork board, The Post, i18n, or sync. Every integration is additive; the README lists the exact touch points (a recruiter route off the "I place candidates" journey, a peeling lip in the landing's bottom-LEFT corner, one new Coach's Lamp puck for Classifieds).
- The `reference/*.jsx` files are design references, not production code — recreate them with this repo's patterns. All user-facing copy goes through the existing i18n layer (EN + PT-BR; "Classifieds" → "Classificados"). Reuse the existing analysis pipeline and storytelling loader rather than re-implementing them.
- Data for each module is one pre-aggregated JSON payload; shapes are in `reference/seed.jsx`. Engine Room data is public/pre-aggregated (no per-user data on that page, ever); recruiter data is firm-scoped.
- If a module seems to require touching anything beyond the listed integration points, STOP and ask me first.

Implementation order (one PR-sized branch each):
1. Recruiter Mode: login gate (firm cards → password/access code) → workspace (Pipeline / Talent Pool / Bullseye) → Dossier → Send prep → Add flow (candidate-New-analysis capture UX, delivers to Bullseye). Firm branding threads from login through the workspace and send flow.
2. The Engine Room: the public dashboard (Tank hero + Who's visiting + What the engine's doing + The fuel that came back) with loading + empty states, opened by the bottom-left peeling lip (green "in the tank" lamp).
3. Classifieds / Classificados: the newspaper job-discovery view (red-marker circle with the "woosh", amber "Analyze N circled"), opened from a candidate-only Coach's Lamp puck, running circled jobs through the existing analysis pipeline.

After each phase: run in both themes and both languages, confirm the existing experiences are pixel-identical to main (git diff should show only additive changes), and compare the new module against its reference before moving on.
