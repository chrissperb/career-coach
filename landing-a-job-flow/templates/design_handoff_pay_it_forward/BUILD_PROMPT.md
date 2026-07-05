# Prompt for Claude Code (paste into your terminal session)

> The `design_handoff_pay_it_forward/` folder is in the repo root (or wherever you dropped it). Adjust the path if needed.

---

I'm adding four features to this repo (React 18 + Vite + Tailwind, dark-mode-by-class, lucide-react, EN/PT-BR i18n). Read `design_handoff_pay_it_forward/README.md` end to end first — it is the spec, and its **Scope guard** section is binding.

CRITICAL GROUND RULES:
- Implement ONLY the four features in the README: (1) BELIEVE logo tweak, (2) "I landed the job" flow, (3) The Landing Zone cork board + peeling lip, (4) The Post lamp item.
- DO NOT modify, restyle, refactor, or "improve" ANY existing experience — the analysis board, prep package, cue cards, rolodex, builders, genie lamp behavior, analysis picker, navigation, i18n, or sync. Every integration is additive; the README lists the exact touch points (a CSS class on the logo tile, one new lamp item appended last, one footer row in the picker dropdown, one CTA on the landing band, new overlays/modals).
- The `reference/*.jsx` files are design references, not production code — recreate them with this repo's patterns. Copy in this codebase's voice goes through the existing i18n layer (EN + PT-BR; PT runs ~25% longer). The Post and PayItForward copy is final — use it verbatim (EN) and translate for PT-BR.
- If a feature seems to require touching anything beyond the listed integration points, STOP and ask me first.

Implementation order (one PR-sized branch each):
1. BELIEVE logo: add `.cc-believe` (from `reference/base.css`), apply to the header CC tile, swap `assets/favicon.svg`, wire `assets/og-image.png` as the og/twitter image.
2. "I landed the job": the 4-step modal (job → LinkedIn URL verification (trust-based v1) → donation (reuse the PayPal pattern from Upgrade.jsx) → clipping celebration + Hall-of-Fame check against `hofBrands`), triggered from the landing band CTA and a new footer row in the analysis picker dropdown. Persist reports via the app's existing storage/sync pattern.
3. The Landing Zone: cork-board overlay (This board / Hall of Fame / The Archives tabs) + the drag-to-peel post-it lip on the landing page corner.
4. The Post: append one puck to the lamp (last item, bottom of the arc) opening the LinkedIn-style card from `reference/ThePost.jsx`.

After each phase: run in both themes and both languages, verify the existing experiences are pixel-identical to main (git diff should show only additive changes), and compare the new feature against the reference before moving on.
