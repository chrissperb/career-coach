# Button

The house action control for Career Coach — amber primary CTA, warm secondary outline, or quiet ghost. Sentence-case labels.

```jsx
<Button variant="primary" size="md">New Analysis</Button>
<Button variant="secondary" leftIcon={<Icon name="upload" />}>Upload PDF</Button>
<Button variant="ghost" size="sm">Reset</Button>
<Button disabled>Generating…</Button>
```

- **variant**: `primary` (amber, the default CTA) · `secondary` (card-surface outline) · `ghost` (text-only, faint fill on hover)
- **size**: `sm` · `md` · `lg`
- **leftIcon / rightIcon**: pass an inline SVG / icon node (Lucide-style, 1.5–1.7px stroke)
- Hover brightens the accent / adds a warm tint; focus shows the amber outline ring.
