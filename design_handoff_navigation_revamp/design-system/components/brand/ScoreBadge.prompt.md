# ScoreBadge & ScoreDots

The fit-verdict language for a **1–5** item score (distinct from the 0–100 `ScoreGauge`). `ScoreBadge` is the tinted verdict chip; `ScoreDots` is the editable 5-dot bar on each post-it.

```jsx
<ScoreBadge score={5} />            {/* Exceptional · green */}
<ScoreDots score={4} interactive onChange={setScore} />
```

- **Levels:** 5 Exceptional (green) · 4 Strong (blue) · 3 Partial (amber) · 2 Limited (orange) · 1 Gap (red).
- `ScoreDots interactive` — dots scale on hover and call `onChange(1–5)`.
- `getScoreConfig(score)` returns the colour/label config for custom layouts.
