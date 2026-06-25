// Interview Prep screen — sidebar (cue cards / live interview / upskilling /
// tracker / starters) + the Prep Package folder. Cue Cards, Pinned items and the
// Rolodex tracker open as their real fullscreen overlays (kept exactly as today).
function InterviewPrepScreen({ job, onOpenPrep, onNewAnalysis, onOpenCueCards, onOpenRolodex }) {
  const { ManilaCard, Icon, Badge } = window.CareerCoach20_a155a5

  const sideBtn = (active) => ({
    display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'left',
    padding: '11px 13px', borderRadius: 'var(--radius-md)', cursor: 'pointer',
    fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600,
    border: '1px solid ' + (active ? 'transparent' : 'var(--border-card)'),
    background: active ? 'var(--accent)' : 'var(--surface-card)',
    color: active ? 'var(--accent-contrast)' : 'var(--text-primary)',
  })

  return (
    <div style={{ display: 'flex', minHeight: 'calc(100vh - 62px)' }}>
      {/* Sidebar */}
      <aside style={{ width: 290, flexShrink: 0, borderRight: '1px solid var(--border-card)', padding: '22px 18px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h2 style={{ margin: '0 0 2px', fontFamily: 'var(--font-body)', fontSize: 17, fontWeight: 700, color: 'var(--text-primary)' }}>Interview Prep</h2>
        <p style={{ margin: '0 0 14px', fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{job.jobTitle} at {job.company}</p>

        <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-md)', background: 'var(--surface-tint)', border: '1px solid var(--border-tint)', marginBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-body)', fontSize: 12.5, fontWeight: 600, color: '#16a34a' }}><Icon name="check" size={14} /> Synced</div>
          <div style={{ fontFamily: 'var(--font-body)', fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>Your sessions sync across devices</div>
        </div>

        <button style={sideBtn(false)} onClick={onOpenCueCards}><Icon name="file-text" size={17} /> Question Cue Cards</button>
        <button style={sideBtn(true)}><Icon name="user" size={17} /> Live Interview Mode</button>
        <button style={sideBtn(false)} onClick={onOpenRolodex}><Icon name="pin" size={17} /> Interview Tracker</button>
        <button style={{ ...sideBtn(false), justifyContent: 'space-between' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}><Icon name="book-open" size={17} /> Upskilling</span>
          <Badge tone="green" subtle>Expert</Badge>
        </button>

        <p style={{ fontFamily: 'var(--font-body)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '14px 0 6px' }}>Quick Start</p>
        {['Full Mock Interview', 'Tell Me About Yourself', 'Why This Role?', 'Behavioral (STAR)', 'Play to My Strengths', 'Address a Gap', 'Salary & Closing'].map(q => (
          <button key={q} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', textAlign: 'left', padding: '8px 6px', border: 'none', background: 'transparent', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 13.5, color: 'var(--text-secondary)' }}>
            <Icon name="chevron-right" size={14} color="var(--accent)" /> {q}
          </button>
        ))}

        <div style={{ marginTop: 'auto', paddingTop: 14, borderTop: '1px solid var(--border-card)' }}>
          <button onClick={onNewAnalysis} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-card)', background: 'var(--surface-card)', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
            <Icon name="plus" size={15} color="var(--accent)" /> New analysis
          </button>
        </div>
      </aside>

      {/* Main panel — Live Interview default, graphics unchanged */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '34px 40px' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 30 }}>
          <ManilaCard onClick={onOpenPrep} />
          <div style={{ width: '100%', maxWidth: 720, textAlign: 'center' }}>
            <div style={{ height: 1, background: 'var(--border-card)', margin: '0 0 22px' }} />
            <h3 style={{ margin: '0 0 6px', fontFamily: 'var(--font-body)', fontSize: 19, fontWeight: 700, color: 'var(--text-primary)' }}>Or run a mock interview</h3>
            <p style={{ margin: '0 0 18px', fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-secondary)' }}>The coach has full context of the job description and your resume. Pick a starter or type below.</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {window.CC_SEED.starters.map(s => (
                <button key={s} style={{ padding: '14px 18px', textAlign: 'left', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-card)', background: 'var(--surface-card)', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{s}</button>
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 18px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-card)', background: 'var(--surface-card)', marginTop: 24 }}>
          <span style={{ flex: 1, fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-muted)' }}>Type your answer or question… (Enter to send, Shift+Enter for new line)</span>
          <button style={{ width: 38, height: 38, borderRadius: '50%', border: 'none', background: 'var(--surface-input)', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="mic" size={18} /></button>
          <button style={{ width: 38, height: 38, borderRadius: '50%', border: 'none', background: 'var(--accent)', color: 'var(--accent-contrast)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="send" size={17} /></button>
        </div>
      </main>
    </div>
  )
}
window.InterviewPrepScreen = InterviewPrepScreen
