# StampLabel

A distressed red rubber stamp — eroded ink via a fractal-noise alpha mask + multiply blend. The "Special Delivery" / "Interview Dossier" motif that brands the Prep Package. Place it `position:absolute` in a corner, slightly rotated.

```jsx
<StampLabel size="sm">Special Delivery</StampLabel>
<StampLabel size="lg" rotate={-3}>Interview Dossier</StampLabel>
<StampLabel rotate={-5}>Sample</StampLabel>
```

- **size**: `sm` (corner tag) · `md` · `lg` (letterhead).
- **rotate** — keep it off-axis; real stamps never land straight.
- Reads best on a warm paper/manila surface (the multiply blend needs a light ground).
