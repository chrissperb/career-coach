# Career Coach — App (UI Kit)

A high-fidelity, click-through recreation of the full Career Coach experience, **starting at the landing page** and routing each persona into its own space. This is the canonical navigation direction.

**Open `index.html`:**

1. **Choose your journey** (landing) — the entry point. Personas 1–2 ("The Comeback" / "The Job Search") route into the **Candidate app**; persona 3 ("The Recruiter") routes into the **Recruiter workspace**. Once you choose, you stay there.

2. **Candidate app** — the **original navigation, preserved**: an always-dark header with the brand, the workflow tab rail (**Analysis · Interview Prep · + New Analysis · Builder**), and the **signature top-right job picker** (logo + title + candidate·company + colour-coded score chip; the dropdown ranks every role best-fit first). The Coach's Lamp floats on the right edge, untouched.
   - **Analysis** — the post-it match board for the selected role.
   - **Interview Prep** — sidebar (Question Cue Cards / Live Interview Mode / Upskilling / Quick-Start) + the manila **Prep Package** dossier overlay. All signature graphics kept as-is; the sidebar footer routes cleanly into a New Analysis.
   - **+ New Analysis** — the JD + résumé input form.
   - **Builder** — résumé + website builders as **their own module** (the configure-options + live-preview layout that defines this surface), decoupled from the per-role browse/prep loop. No "apply" tracking.
   - Candidates **never** see the recruiter option.

3. **Recruiter workspace** — persona 3's distinct, paid space: its own header (with a top-right **role picker** mirroring the candidate one), a candidate pipeline ranked by fit per client role, "Interview kit" + "Work as →".

## Composition
Built entirely from this design system's primitives via `window.CareerCoach20_a155a5` — `TabNav`, `CoachLamp`, `ScoreGauge`, `PostitCard`, `ManilaCard`, `StampLabel`, `Button`, `Badge`, `Card`, `Input`, `Icon`. Screens are plain babel files registered on `window`; `seed.jsx` holds the multi-job sample data + the recruiter pipeline.

## Files
`index.html` · `seed.jsx` · `Landing.jsx` · `JobPicker.jsx` · `AnalysisScreen.jsx` · `NewAnalysisScreen.jsx` · `InterviewPrepScreen.jsx` · `BuilderScreen.jsx` · `RecruiterApp.jsx` · `PrepPackageOverlay.jsx`

> Navigation principles captured here (from review): the top-right job picker is a signature element and stays exactly as it was; builders are their own module (no apply stage); journeys are sticky (candidates don't see Pro/recruiter); Interview Prep keeps every graphic element; the Coach's Lamp is untouched.
