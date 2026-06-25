# TabNav

The header workflow tab bar — a dark inset pill rail with a solid **amber** pill on the active tab. The "Pro" tab is tinted amber with a sparkles glyph. This is the unifying primary nav so personas 1–3 stay in one continuous workflow.

```jsx
<TabNav activeId={tab} onChange={setTab} />
<TabNav
  tabs={[{id:'analysis',label:'Analysis'},{id:'prep',label:'Interview Prep'},{id:'new',label:'+ New Analysis'},{id:'pro',label:'Pro',pro:true}]}
  activeId="analysis" onChange={setTab}
/>
```

- Sits on the always-dark header (`--bg-header`). Scrolls horizontally on mobile (no scrollbar).
- Mark the paid surface with `pro: true`.
