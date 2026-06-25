// Builder module — résumé + website builders as their own space (decoupled from
// the per-role browse/prep loop). Keeps the signature configure-options + live
// preview layout that defines this part of the platform.
function BuilderScreen({ job }) {
  const { Icon, Button, Badge } = window.CareerCoach20_a155a5
  const [tool, setTool] = React.useState('resume')
  const [layout, setLayout] = React.useState('Designed')
  const [length, setLength] = React.useState('2 pages')
  const [tailor, setTailor] = React.useState('Tailor to this role')
  const [bg, setBg] = React.useState('Something Blue')

  const Seg = ({ value, set, options }) => (
    <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap' }}>
      {options.map(o => {
        const on = value === o
        return <button key={o} onClick={() => set(o)} style={{ padding: '7px 14px', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap',
          border: '1px solid ' + (on ? 'transparent' : 'var(--border-card)'), background: on ? 'var(--accent)' : 'var(--surface-card)', color: on ? 'var(--accent-contrast)' : 'var(--text-secondary)' }}>{o}</button>
      })}
    </div>
  )
  const Label = ({ children }) => <p style={{ fontFamily: 'var(--font-body)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', margin: '0 0 8px' }}>{children}</p>

  const toolBtn = (id, icon, name, tint) => {
    const on = tool === id
    return (
      <button onClick={() => setTool(id)} style={{ display: 'flex', alignItems: 'center', gap: 11, width: '100%', textAlign: 'left', padding: '11px 13px', borderRadius: 'var(--radius-md)', cursor: 'pointer',
        border: '1px solid ' + (on ? 'var(--accent)' : 'var(--border-card)'), background: on ? 'var(--surface-tint)' : 'var(--surface-card)', color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600 }}>
        <span style={{ width: 30, height: 30, borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: tint + '22', color: tint }}><Icon name={icon} size={17} /></span>
        {name}
      </button>
    )
  }

  return (
    <div style={{ display: 'flex', minHeight: 'calc(100vh - 62px)' }}>
      <aside style={{ width: 270, flexShrink: 0, borderRight: '1px solid var(--border-card)', padding: '22px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 14 }}><Icon name="file-text" size={16} color="var(--accent)" /><h2 style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: 17, fontWeight: 700, color: 'var(--text-primary)' }}>Builder</h2></div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 18 }}>
          {toolBtn('resume', 'file-text', 'Résumé Builder', '#d97706')}
          {toolBtn('website', 'globe', 'Website Builder', '#16a34a')}
        </div>
        <Label>Saved résumés</Label>
        {['Fernando — Delivery PM', 'Fernando — AI Programs'].map(r => (
          <button key={r} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', textAlign: 'left', padding: '9px 10px', marginBottom: 6, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-card)', background: 'var(--surface-input)', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-secondary)' }}>
            <Icon name="file-text" size={15} color="var(--text-muted)" /> {r}
          </button>
        ))}
      </aside>

      <main style={{ flex: 1, display: 'flex', minWidth: 0 }}>
        {/* Config panel */}
        <div style={{ width: 360, flexShrink: 0, borderRight: '1px solid var(--border-card)', padding: '26px 26px 40px', overflowY: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 22 }}>
            <Icon name={tool === 'resume' ? 'file-text' : 'globe'} size={18} color="var(--accent)" />
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700, color: 'var(--text-primary)' }}>{tool === 'resume' ? 'Résumé Builder' : 'Website Builder'}</h3>
          </div>

          <div style={{ marginBottom: 20 }}><Label>Layout</Label><Seg value={layout} set={setLayout} options={['Designed', 'ATS-clean']} /></div>
          <div style={{ marginBottom: 20 }}><Label>Length</Label><Seg value={length} set={setLength} options={['1 page', '2 pages']} /></div>
          <div style={{ marginBottom: 20 }}><Label>Tailoring</Label><Seg value={tailor} set={setTailor} options={['General', 'Tailor to this role']} />
            <p style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-muted)', margin: '8px 0 0' }}>Tailored to <strong style={{ color: 'var(--text-secondary)' }}>{job.jobTitle}</strong> at {job.company}.</p>
          </div>
          <div style={{ marginBottom: 24 }}><Label>Background color</Label><Seg value={bg} set={setBg} options={['Something Blue', 'Geniuses Green', 'CC Pastel']} /></div>

          <div style={{ borderRadius: 'var(--radius-md)', border: '1px dashed var(--border-card)', padding: 14, marginBottom: 22 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)' }}>Starting block</span>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 13, color: 'var(--text-muted)' }}>using this role</span>
            </div>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-secondary)', margin: '8px 0 0' }}>Saved résumés · upload · LinkedIn URL</p>
          </div>

          <Button leftIcon={<Icon name="sparkles" size={16} />} style={{ width: '100%' }}>{tool === 'resume' ? 'Generate résumé' : 'Generate website'}</Button>
        </div>

        {/* Preview pane */}
        <div style={{ flex: 1, minWidth: 0, padding: '26px 30px', background: 'var(--bg-page)' }}>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 12px' }}>Draft preview — generate to create your {tool === 'resume' ? 'résumé' : 'site'}</p>
          {tool === 'resume' ? <ResumePreview job={job} /> : <SitePreview job={job} />}
        </div>
      </main>
    </div>
  )
}

function ResumePreview({ job }) {
  return (
    <div style={{ maxWidth: 640, margin: '0 auto', background: '#fff', borderRadius: 6, overflow: 'hidden', boxShadow: 'var(--shadow-raised)' }}>
      <div style={{ background: '#1e293b', color: '#fff', padding: '26px 30px' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 34, fontWeight: 700 }}>{window.CC_SEED.candidate}</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 17, opacity: 0.85 }}>{job.jobTitle}</div>
        <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, opacity: 0.6, marginTop: 6 }}>City, Country · you@email.com · +1 555 000 0000 · linkedin.com/in/you</div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 20, padding: '24px 30px' }}>
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 700, color: '#1d4ed8', borderBottom: '1px dashed #93c5fd', paddingBottom: 3, marginBottom: 8 }}>PROFESSIONAL SUMMARY</div>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 11.5, color: '#334155', lineHeight: 1.6, margin: '0 0 18px' }}>Your tailored professional summary will appear here — a few sharp sentences positioning you for this exact role.</p>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 700, color: '#1d4ed8', borderBottom: '1px dashed #93c5fd', paddingBottom: 3, marginBottom: 8 }}>EXPERIENCE</div>
          <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 700, color: '#0f172a' }}>{job.company}</div>
          <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: '#64748b', marginBottom: 6 }}>{job.jobTitle} · 20XX – Present</div>
          {job.cards.slice(0, 3).map((c, i) => (
            <div key={i} style={{ display: 'flex', gap: 6, marginBottom: 5 }}>
              <span style={{ color: '#1d4ed8' }}>•</span>
              <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: '#475569', lineHeight: 1.4 }}>{c.resumeExamples[0]}</span>
            </div>
          ))}
        </div>
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 700, color: '#1d4ed8', borderBottom: '1px dashed #93c5fd', paddingBottom: 3, marginBottom: 8 }}>SKILLS</div>
          {job.cards.map((c, i) => (
            <div key={i} style={{ fontFamily: 'var(--font-body)', fontSize: 10.5, color: '#475569', padding: '4px 0', borderBottom: '1px solid #f1f5f9' }}>{c.title}</div>
          ))}
        </div>
      </div>
    </div>
  )
}

function SitePreview({ job }) {
  return (
    <div style={{ maxWidth: 700, margin: '0 auto', background: '#fff', borderRadius: 8, overflow: 'hidden', boxShadow: 'var(--shadow-raised)' }}>
      <div style={{ background: 'linear-gradient(135deg,#0f172a,#1e3a8a)', color: '#fff', padding: '46px 40px' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 40, fontWeight: 700 }}>{window.CC_SEED.candidate}</div>
        <div style={{ fontFamily: 'var(--font-body)', fontSize: 15, opacity: 0.85, marginTop: 4 }}>{job.jobTitle} — positioning for {job.company}</div>
        <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
          {['About', 'Experience', 'Portfolio', 'Contact'].map(n => <span key={n} style={{ fontFamily: 'var(--font-body)', fontSize: 12, padding: '5px 12px', borderRadius: 99, background: 'rgba(255,255,255,0.12)' }}>{n}</span>)}
        </div>
      </div>
      <div style={{ padding: '26px 40px' }}>
        <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94a3b8', marginBottom: 10 }}>Selected work</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {job.cards.slice(0, 4).map((c, i) => (
            <div key={i} style={{ border: '1px solid #e2e8f0', borderRadius: 8, padding: 14 }}>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: 12.5, fontWeight: 700, color: '#0f172a' }}>{c.title}</div>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: '#64748b', marginTop: 4 }}>{c.resumeExamples[0]}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
window.BuilderScreen = BuilderScreen
