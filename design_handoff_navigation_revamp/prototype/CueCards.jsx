// Question Cue Cards — fullscreen overlay, kept exactly as the shipped app:
// All / Pinned filter, category-themed sticky notes, pin toggle, Caveat questions.
function CueCards({ onClose }) {
  const { Icon } = window.CareerCoach20_a155a5
  const themes = window.CC_SEED.cueThemes
  const [pins, setPins] = React.useState(() => window.CC_SEED.questions.filter(q => q.pinned).map(q => q.question))
  const ordered = window.CC_SEED.questions
  const pinnedList = ordered.filter(q => pins.includes(q.question))
  const [filter, setFilter] = React.useState(pinnedList.length ? 'pinned' : 'all')
  const shown = filter === 'pinned' ? pinnedList : ordered

  React.useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  const togglePin = q => setPins(p => p.includes(q) ? p.filter(x => x !== q) : [...p, q])

  const FilterBtn = ({ id, children }) => {
    const active = filter === id
    return <button onClick={() => setFilter(id)} style={{ padding: '5px 12px', borderRadius: 'var(--radius-sm)', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 600, background: active ? 'var(--accent)' : 'transparent', color: active ? 'var(--accent-contrast)' : 'var(--text-secondary)' }}>{children}</button>
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 60, backdropFilter: 'blur(3px)', background: 'color-mix(in srgb, var(--bg-page) 95%, transparent)', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '16px 24px', borderBottom: '1px solid var(--border-card)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Icon name="file-text" size={20} color="var(--accent)" />
          <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, color: 'var(--text-primary)' }}>Question Cue Cards</h2>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-input)', background: 'var(--surface-input)', padding: 2 }}>
            <FilterBtn id="all">All {ordered.length}</FilterBtn>
            <FilterBtn id="pinned">📌 Pinned {pinnedList.length}</FilterBtn>
          </div>
          <button onClick={onClose} aria-label="Close cue cards" style={{ width: 36, height: 36, borderRadius: '50%', border: '1px solid var(--border-input)', background: 'var(--surface-input)', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="x" size={18} /></button>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
        {shown.length === 0 ? (
          <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
            <p style={{ maxWidth: 360, fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-secondary)' }}>No pinned questions yet. Tap the pin on any cue card to save your favorites here for quick reference during the interview.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20, maxWidth: 1100, margin: '0 auto' }}>
            {shown.map((q, i) => {
              const theme = themes[q.category] || themes['Role-Specific']
              const pinned = pins.includes(q.question)
              return (
                <div key={q.question} className="cc-postit" style={{ position: 'relative', overflow: 'hidden', backgroundColor: theme.bg, transform: `rotate(${(i % 2 === 0 ? -1 : 1) * 0.6}deg)`, boxShadow: '2px 6px 16px rgba(0,0,0,0.22), 0 1px 3px rgba(0,0,0,0.10)', borderRadius: 4 }}>
                  <div style={{ height: 8, background: theme.strip, opacity: 0.85 }} />
                  <button onClick={() => togglePin(q.question)} title={pinned ? 'Unpin' : 'Pin to cue cards'} style={{ position: 'absolute', top: 10, right: 10, border: 'none', background: 'transparent', cursor: 'pointer', color: theme.ink, opacity: pinned ? 1 : 0.4 }}>
                    <Icon name="pin" size={16} style={{ transform: pinned ? 'none' : 'rotate(20deg)' }} />
                  </button>
                  <div style={{ padding: '16px 20px 20px' }}>
                    <span style={{ display: 'inline-block', fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', opacity: 0.6, color: theme.ink, marginBottom: 8, paddingRight: 22 }}>{q.category}</span>
                    <p style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 23, fontWeight: 600, lineHeight: 1.2, color: theme.ink }}>{q.question}</p>
                    {q.why && <p style={{ margin: '8px 0 0', fontFamily: 'var(--font-body)', fontSize: 12, lineHeight: 1.5, color: theme.sub, opacity: 0.85 }}>{q.why}</p>}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
window.CueCards = CueCards
