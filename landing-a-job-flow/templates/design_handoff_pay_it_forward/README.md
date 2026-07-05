# Handoff: Pay It Forward — The Landing Zone, "I landed the job", BELIEVE logo & The Post

## Overview
This package covers **exactly four additive features** for the existing CareerCoach production app (https://github.com/fefoabreu/career-coach · live at https://fefoabreu.me/career-coach/):

1. **The BELIEVE logo tweak** — the CC tile hung slightly crooked with tape (favicon, header lockup, share banner).
2. **"I landed the job" flow** — report a landed role → LinkedIn verification → pay-it-forward donation → "stop the presses" celebration.
3. **The Landing Zone** — a cork-board wall of everyone who landed, opened by a peeling post-it corner ("the lip") on the landing/journey page, with Hall of Fame and Archives tabs.
4. **The Post** — the founder's LinkedIn launch post, opened from a new last puck on the Coach's Lamp.

## ⚠️ Scope guard — read first
**Implement ONLY the four features above. Touch nothing else.** The production app has sophisticated, tailored experiences (analysis board, prep package, cue cards, rolodex, builders, genie lamp, pickers, i18n, sync) that this handoff must NOT modify, restyle, or "improve". Every integration point below is **additive**: a new overlay, a new modal, a new lamp item, a class on the existing logo tile, one new line in an existing dropdown. If implementing a feature seems to require editing an existing component beyond the listed integration points, stop and ask.

## About the Design Files
The `reference/*.jsx` files are **design references created in HTML/JSX prototyping** — they show intended look and behavior but are not production code. Recreate them in the repo's environment (React 18 + Vite + Tailwind, dark-mode-by-class, `lucide-react`, EN/PT-BR i18n). All copy must go through the existing i18n layer (PT-BR runs 20–30% longer).

## Fidelity
**High-fidelity.** Colors, type, spacing, copy, and motion values are final unless listed under Open items.

---

## Feature 1 — BELIEVE logo (`reference/base.css`, `assets/`)
A quiet Ted Lasso BELIEVE-sign nod. The amber CC tile is rotated **-4°** with a translucent tape strip across **each top corner**. Nothing else about the brand changes.

- CSS helper (copy from `reference/base.css`): `.cc-believe` — `transform: rotate(-4deg)`; `::before`/`::after` = tape strips 42% × 14% of tile size, `top: -7%`, `left/right: -13%`, rotated ∓38°, fill `linear-gradient(180deg, rgba(250,246,232,.85), rgba(226,217,190,.68))`, `box-shadow: 0 1px 2px rgba(0,0,0,.15)`, radius 1px.
- Apply to: the **header logo tile** wherever the CC tile renders (wordmark lockup stays untouched otherwise).
- **Favicon**: replace with `assets/favicon.svg` (tile pre-rotated, tape baked in).
- **Share/OG banner**: `assets/og-image.png` (1200×630) — dark dot-grid desk, taped tile, Caveat wordmark, tagline "Score your résumé · get interview ready · pay it forward", amber `#AIforGood` chip. Wire as `og:image` / `twitter:image`.

## Feature 2 — "I landed the job" flow (`reference/PayItForward.jsx`)
A 4-step modal (600px card, radius 16, scrim `rgba(10,7,4,0.78)` + 4px blur). Step dots (22px circles, amber fill when reached) with Caveat labels: **The job → Make it official → Pay it forward → Stop the presses**.

1. **The job** — pick the landed role from the user's saved analyses (logo + title + company rows, amber border + tint when selected) or type a different company in a quiet input.
2. **Make it official (verification)** — paste the LinkedIn announcement URL ("the 'I'm happy to share…' post or your updated profile. If you told LinkedIn, that's good enough for us."). "Verify" → green input border + tinted confirmation row: "✓ Announcement found — {role} at {company}. Congratulations!" **v1 is trust-based** (any URL accepted); see Open items.
3. **Pay it forward (donation)** — three preset cards + custom: $5 "a coffee" / $20 "most common" / $50 "a full boost" (Caveat 26px amounts, 11px captions), "$ you pick" input. Primary CTA "💛 Donate $N & go to press". Skip link (Caveat, muted): "not today — take me to press anyway". Donation is **always optional**.
4. **Stop the presses** — Caveat lead "stop the presses — you're in the next edition"; a paper clipping preview (`#f5efdd`, -1° rotation, postit shadow): dated rule, grayscale initials square, Georgia 19px headline "{Name} lands {role} at {company}", italic byline "Reported {month} {year} · via CareerCoach · connect on LinkedIn". If the company matches the big-brand list (`reference/seed.jsx` → `hofBrands`: Apple, Microsoft, Google, Amazon, Tesla, Meta, NBA, NFL, MLB, JPMorgan, Visa, Mastercard, Capital One, Nike, Adidas, Netflix, Nintendo, Disney, Ferrari): ⭐ on the clipping + amber-gradient ribbon "⭐ {company} — you just made the Hall of Fame". CTAs: "Read the Chronicle" (opens The Landing Zone) / "Done".

**Entry points (both additive):**
- Landing/journey page band: primary CTA **"I landed the job"** (existing pay-it-forward band).
- **Job picker dropdown footer** (`reference/JobPicker.jsx`): one new row under the ranked list, dashed top border, Caveat 16.5px in `--accent-hover`: **"🎉 landed one of these? tell the coach"** → opens the modal with the active job preselected. *This is the only change to the picker — do not alter anything else about it.*
- Explicitly **removed**: no "I landed this job" link on the Analysis summary card.

## Feature 3 — The Landing Zone (`reference/CorkBoard.jsx` + lip in `reference/Landing.jsx`)
The memorable pay-it-forward wall: a cafeteria/campus **cork board** where every landed job is a pinned, textured, 3D post-it announcement.

- **Fullscreen overlay**: dark scrim; **wooden frame** (nested brown borders + deep shadow) around a **cork surface** (`#b98d5e` + fractal-noise SVG grain — inline data-URI in the reference file).
- **Title card** pinned top-center (-0.8° tilt, paper grain): Caveat 34px **"The Landing Zone"**, sub "they landed the job — pin yours next ✎", gold push pin.
- **Announcement post-its**: category-tinted paper with grain, hand tilts, layered drop shadows, **glossy push pin** (radial-gradient sphere + cast shadow) at top-center; grayscale initials photo, name + "landed {role} at {company}", date line, Caveat quote, "Connect on LinkedIn" link. Hover: straighten + lift + deeper shadow. Data shape: `seed.jsx` → `chronicle.issues[].stories`.
- **Tabs** (pinned paper tabs): **This board · Hall of Fame · The Archives**. Hall of Fame = gold walk-of-fame stars grid (big-brand landings; visual will get a later pass — ship as-is). Archives = older boards by issue/date with an aging treatment so alumni can find their week years later.
- **The lip** (landing page, fixed bottom-right, 130px + peel): a **post-it corner peeling back over cork texture**; revealed under the fold, a tiny pinned yellow note — "**The Landing Zone** / they landed — pin yours next ✎" with a glossy red pin. **Drag** diagonally like flipping a page (pointer events; peel progress drives a `clip-path` polygon; ~90px threshold opens) or **click** to open. Snaps back on release (`0.28s cubic-bezier(0.22,1,0.36,1)`); hover nudges the peel +10px.
- The newspaper variant in the prototype history is **not** part of this handoff — cork board only.

## Feature 4 — The Post (`reference/ThePost.jsx`)
A personal note from the founder, rendered as a faithful LinkedIn post.

- **Trigger**: one new puck on the existing Coach's Lamp (genie menu) — **added as the last item at the bottom of the arc**, LinkedIn-post glyph (rounded rect + avatar circle + text lines, 1.7px stroke), hover label **"The Post"**, icon tint `#8ec3ea`. *No other lamp changes.*
- **Overlay**: dark scrim; Caveat caption above the card: "from me, to you — the post that started it ✎". White LinkedIn card (560px, radius 10): blue FA avatar, "**Fernando Abreu** · You", "Technical Program Manager · Builder of CareerCoach", "Now · 🌐". Body **collapsed after the hook** ("Today I was supposed to pick up my 10-year crystal at Microsoft…") with a working **"…see more"**. Expanded: the full launch story, "→" feature list, beta link, the Obrigado paragraph, "I'm rooting for you! 🧡", bold blue hashtags. **Link preview card**: `#d4e2f0` banner "CareerCoach · AI for Good", `#eef3f8` footer with title + "fefoabreu.me". Social row: stacked 👍🧡👏 circles, "João Birk and 247 others", "38 comments · 12 reposts". Like/Comment/Repost/Send buttons (hover `#f0f0f0`). **Use the exact copy in `reference/ThePost.jsx` — it is final.** LinkedIn-native system font stack inside the card (not Caveat).

---

## Interactions & Behavior (all four)
- Overlays/modals: Esc + scrim-click close; card click stops propagation.
- Motion: pops/settles use `cubic-bezier(0.34,1.56,0.64,1)`; slides/peels `cubic-bezier(0.22,1,0.36,1)`; hover lifts 0.15s. Respect `prefers-reduced-motion`.
- Focus: 2px amber outline, offset 2px (existing app convention).

## State Management
New state only: modal flags (`payItForwardOpen` + step/selection/verification/amount, `landingZoneOpen` + tab/issue, `thePostOpen` + expanded), lip peel progress (local). Landed reports need persistence (who/role/company/date/quote/LinkedIn URL/HoF flag) — follow the app's existing sync/storage pattern.

## Design Tokens
Use the app's existing warm palette; feature-specific values are inline in the reference files (cork `#b98d5e`, paper `#f5efdd`/`#fdfaf0`, ink `#2a2113`, stamp red `#b2261e`, LinkedIn blue `#0a66c2`). `.cc-believe` is the only new global CSS.

## Assets
`assets/favicon.svg` · `assets/og-image.png` (1200×630). All textures (cork, paper grain) are inline fractal-noise SVG data-URIs in the reference files — no image files needed.

## Files
- `reference/PayItForward.jsx` — the 4-step flow (final copy)
- `reference/CorkBoard.jsx` — The Landing Zone overlay
- `reference/Landing.jsx` — **only the `NewspaperLip` function** (the peeling corner) is in scope; ignore the rest of this file
- `reference/JobPicker.jsx` — **only the dropdown footer row** ("landed one of these?") is in scope; the picker itself already exists in production (`AnalysisPicker.jsx`) — do not restyle it
- `reference/ThePost.jsx` — The Post card (final copy)
- `reference/seed.jsx` — data shapes: `chronicle.issues[].stories`, `hallOfFame`, `hofBrands`
- `reference/base.css` — the `.cc-believe` helper (plus existing helpers for context; only `.cc-believe` is new)

## Open items
1. **LinkedIn verification** is trust-based in v1; a real check (server-side oEmbed fetch of the post) can come later.
2. **Donation payments** — reuse the PayPal wiring pattern already in `Upgrade.jsx`; provider/amounts config TBD.
3. **Hall of Fame visual** — ships as the gold-star grid; owner wants a design pass later. Build it data-driven so the visual can swap.
