# PostitCard

The signature assessment data card — a near-square sticky note with a deterministic hand tilt, an adhesive colour strip, a stamped category label, résumé evidence, an editable 5-dot score, and a handwritten "your notes" area. Lifts on hover.

```jsx
<PostitCard
  category="responsibility"
  title="Establish a robust delivery rhythm"
  score={5}
  resumeExamples={[
    '10 years as Principal PM driving MCEM governance…',
    'WW-ORB and DRM Panelist: active seat at ISD…',
  ]}
  defaultExpanded
  description="Owns the operating cadence across Sales & Delivery…"
  talkingPoints={['Frame it around the ISD operating rhythm', 'Cite the DRM panel seat']}
  onScoreChange={setScore}
/>
```

- **category**: `responsibility` (yellow) · `required` (purple) · `preferred` (green) · `role` (blue) — colour + label.
- Lay several on a `display:grid` board; the per-card tilt makes them read as hand-placed paper.
- Composes `ScoreBadge` + `ScoreDots`. Click the title row to expand.
