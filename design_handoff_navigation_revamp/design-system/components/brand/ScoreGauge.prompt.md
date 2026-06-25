# ScoreGauge

The signature circular "xx% match" ring. Colour is keyed to the same thresholds used everywhere: ≥90 green · ≥70 blue · ≥50 amber · else red. Shared identically across the Analysis header and the Prep Package summary.

```jsx
<ScoreGauge score={96} />
<ScoreGauge score={72} size={108} track="#e7d8b0" textColor="#5b4423" subColor="#9a7b48" />
```

- **score** 0–100. **size** diameter (default 144). **label** handwritten sub-label (default "match", set in Caveat).
- Export `gaugeColor(score)` exposes the threshold colour for reuse (chips, bars).
