// JobPicker — the signature top-right analysis switcher, recreated from the
// shipped AnalysisPicker: logo + title + candidate·company + colour-coded score
// chip + chevron; dropdown lists every role best-fit first.
function JobPicker({ jobs, activeId, onSelect, onLanded }) {
  const { Icon } = window.CareerCoach20_a155a5
  const [open, setOpen] = React.useState(false)
  const active = jobs.find(j => j.id === activeId) || jobs[0]
  const ranked = [...jobs].sort((a, b) => b.overallScore - a.overallScore)

  const chipColors = pct => pct >= 85
    ? { fg: '#14532d', bg: '#bbf7d0' } : pct >= 70
    ? { fg: '#1e3a8a', bg: '#bfdbfe' } : pct >= 50
    ? { fg: '#7c2d12', bg: '#fde68a' } : { fg: '#7f1d1d', bg: '#fecaca' }

  const Logo = ({ job, size = 30, radius = 8 }) => (
    <span style={{ width: size, height: size, borderRadius: radius, flexShrink: 0, background: job.logoBg, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-body)', fontSize: size * 0.4, fontWeight: 700 }}>{job.logo}</span>
  )
  const Chip = ({ pct, big }) => {
    const c = chipColors(pct)
    return <span style={{ flexShrink: 0, borderRadius: 99, fontWeight: 800, fontFamily: 'var(--font-body)', fontSize: big ? 12 : 11, padding: big ? '2px 8px' : '1px 6px', color: c.fg, background: c.bg }}>{pct}%</span>
  }

  return (
    <div style={{ position: 'relative' }}>
      <button onClick={() => setOpen(o => !o)} title="Switch analysis" style={{
        display: 'flex', alignItems: 'center', gap: 10, borderRadius: 'var(--radius-md)',
        padding: '6px 10px', cursor: 'pointer', width: 'min(420px, 38vw)', minWidth: 240,
        background: 'var(--bg-header-nav)', border: '1px solid var(--border-header)',
      }}>
        <Logo job={active} />
        <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, textAlign: 'left', lineHeight: 1.2, flex: 1 }}>
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: '#fef9ec', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{active.jobTitle}</span>
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--text-header-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{window.CC_SEED.candidate} · {active.company}</span>
        </span>
        <Chip pct={active.overallScore} />
        <Icon name="chevron-down" size={16} color="var(--text-header-muted)" />
      </button>

      {open && (
        <React.Fragment>
          <div style={{ position: 'fixed', inset: 0, zIndex: 40 }} onClick={() => setOpen(false)} />
          <div style={{ position: 'absolute', right: 0, marginTop: 6, width: 420, maxWidth: '90vw', maxHeight: '70vh', overflowY: 'auto', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-raised)', zIndex: 50, padding: 6, background: 'var(--surface-card)', border: '1px solid var(--border-card)' }}>
            {ranked.map(j => {
              const isActive = j.id === active.id
              return (
                <button key={j.id} onClick={() => { onSelect(j.id); setOpen(false) }} style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '8px 10px', borderRadius: 'var(--radius-md)', textAlign: 'left', cursor: 'pointer', border: 'none',
                  background: isActive ? 'var(--surface-tint)' : 'transparent',
                }}>
                  <Logo job={j} size={36} radius={9} />
                  <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 }}>
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{j.jobTitle}</span>
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{window.CC_SEED.candidate} · {j.company}</span>
                  </span>
                  <Chip pct={j.overallScore} big />
                  {isActive && <Icon name="check" size={16} color="#16a34a" />}
                </button>
              )
            })}
            {onLanded && (
              <button onClick={() => { setOpen(false); onLanded(active.id) }} style={{ width: '100%', marginTop: 4, padding: '11px 10px', border: 'none', borderTop: '1px dashed var(--border-card)', background: 'transparent', cursor: 'pointer', fontFamily: 'var(--font-display)', fontSize: 16.5, color: 'var(--accent-hover)' }}>
                🎉 landed one of these? tell the coach
              </button>
            )}
          </div>
        </React.Fragment>
      )}
    </div>
  )
}
window.JobPicker = JobPicker
