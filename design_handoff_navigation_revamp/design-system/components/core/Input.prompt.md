# Input

Warm text field on the input surface. Focus shows the amber ring. `multiline` renders a textarea; `lined` gives the notebook-ruled, Caveat-faced "your notes" treatment.

```jsx
<Input placeholder="e.g. Jane Smith" />
<Input multiline rows={6} placeholder="Paste the full job description…" />
<Input multiline lined placeholder="jot down your thoughts, examples, reminders…" />
<Input leftIcon={<Icon name="search" size={16} />} placeholder="Search…" />
```

- **multiline** — textarea. **lined** — ruled lines + Caveat (post-it notes, margin jottings).
- **leftIcon** — inline icon node.
