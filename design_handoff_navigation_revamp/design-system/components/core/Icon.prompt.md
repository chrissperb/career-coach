# Icon

The house icon style — a curated set of Lucide glyphs (rounded, ~1.7px stroke, outline), rendered inline so colour and stroke inherit `currentColor`.

```jsx
<Icon name="sparkles" size={16} />
<Icon name="chevron-right" />
<Button leftIcon={<Icon name="download" size={16} />}>Download .md</Button>
```

- **name**: one of the curated set — `sparkles`, `chevron-down/up/right`, `arrow-right`, `check`, `x`, `plus`, `search`, `copy`, `download`, `printer`, `user`, `users`, `moon`, `sun`, `send`, `mic`, `globe`, `briefcase`, `map-pin`, `calendar`, `external-link`, `file-text`, `book-open`, `lightbulb`, `compass`, `pin`, `linkedin`, `settings`, `help-circle`, `refresh`, `trash`, `loader`.
- **size** / **strokeWidth** / **color** — defaults 20 / 1.7 / currentColor.
- For glyphs outside this set, load Lucide from CDN (`https://unpkg.com/lucide@latest`) or pass your own SVG.
