// Landing — "Choose your journey". The entry point: routes personas 1–2 into
// the Candidate app and persona 3 into the Recruiter workspace. Once chosen, you
// stay there (candidates never see the recruiter option again).
function Landing({ onChoose, onOpenChronicle, onLanded }) {
  const { Button, Badge, Icon } = window.CareerCoach20_a155a5

  const JOURNEYS = [
    { id: 'candidate', persona: 'comeback', icon: 'compass', strip: '#fbbf24', tint: '#78350f', noteBg: '#fefce8',
      kicker: 'The Comeback', title: 'I was just laid off',
      body: 'Years of real experience, suddenly between roles. Revamp your résumé, stand up a personal site, and get your story straight — fast.',
      features: ['Fit-gap analysis on any job', 'Tailored, ATS-ready résumé', 'A portfolio site that positions you'],
      tier: 'free', cta: 'Start my comeback' },
    { id: 'candidate', persona: 'search', icon: 'briefcase', strip: '#60a5fa', tint: '#1e40af', noteBg: '#eff6ff',
      kicker: 'The Job Search', title: 'I’m actively applying',
      body: 'Score every role, close your gaps, and walk into each interview with a plan — cue cards, a live mock, and a Special-Delivery prep dossier.',
      features: ['Question cue cards & live mock', 'The “Special Delivery” Prep Package', 'Interview tracker rolodex'],
      tier: 'free', cta: 'Prep my next interview' },
    { id: 'recruiter', persona: 'recruiter', icon: 'users', strip: '#a78bfa', tint: '#581c87', noteBg: '#fdf4ff',
      kicker: 'The Recruiter', title: 'I place candidates',
      body: 'Capture every role across your clients, pool your candidates, and see exactly how each one stacks up — and how to prep them to win.',
      features: ['Roles across all your clients', 'Rank candidates vs. any JD', 'Generate interview kits at scale'],
      tier: 'pro', cta: 'Open Recruiter Mode' },
  ]

  function JourneyCard({ j, i }) {
    const [hover, setHover] = React.useState(false)
    const tilt = (i - 1) * 0.7
    return (
      <div onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
        style={{ position: 'relative', flex: 1, minWidth: 280, maxWidth: 360, background: 'var(--surface-card)', border: '1px solid var(--border-card)', borderRadius: 'var(--radius-lg)', overflow: 'hidden',
          boxShadow: hover ? 'var(--shadow-raised)' : 'var(--shadow-card)',
          transform: hover ? 'translateY(-6px) rotate(0deg)' : `translateY(0) rotate(${tilt}deg)`,
          transition: 'transform var(--dur-base) var(--ease-out), box-shadow var(--dur-base) ease' }}>
        <div style={{ height: 7, background: j.strip, opacity: 0.9 }} />
        <div style={{ padding: '26px 26px 28px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <span style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: j.noteBg, color: j.tint }}><Icon name={j.icon} size={24} /></span>
            {j.tier === 'pro' ? <Badge tone="amber">Pro</Badge> : <Badge tone="green" subtle>Free · pay it forward</Badge>}
          </div>
          <p style={{ margin: '0 0 2px', fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--accent-hover)' }}>{j.kicker}</p>
          <h3 style={{ margin: '0 0 10px', fontFamily: 'var(--font-body)', fontSize: 23, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.15 }}>{j.title}</h3>
          <p style={{ margin: '0 0 18px', fontFamily: 'var(--font-body)', fontSize: 14.5, lineHeight: 1.6, color: 'var(--text-secondary)' }}>{j.body}</p>
          <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 22px', display: 'flex', flexDirection: 'column', gap: 9 }}>
            {j.features.map(f => (
              <li key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: 9, fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-primary)' }}>
                <Icon name="check" size={16} color={j.strip} style={{ marginTop: 2, flexShrink: 0 }} /> {f}
              </li>
            ))}
          </ul>
          <Button variant={j.tier === 'pro' ? 'primary' : 'secondary'} style={{ width: '100%' }} rightIcon={<Icon name="arrow-right" size={16} />} onClick={() => onChoose(j.id, j.persona)}>{j.cta}</Button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh' }}>
      <header style={{ position: 'sticky', top: 0, zIndex: 40, background: 'var(--bg-header)', borderBottom: '2px solid var(--border-header)', padding: '14px 36px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
          <div className="cc-believe" style={{ width: 36, height: 36, borderRadius: 'var(--radius-sm)', background: '#fbbf24', color: '#2c1f14', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 18 }}>CC</div>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 23, color: '#fef9ec', letterSpacing: '.03em', whiteSpace: 'nowrap' }}>Career Coach</span>
        </div>
        <Button variant="ghost" size="sm" style={{ color: '#c89a64' }}>Sign in</Button>
      </header>

      <section style={{ textAlign: 'center', padding: '64px 24px 30px', maxWidth: 760, margin: '0 auto' }}>
        <Badge tone="amber" subtle style={{ marginBottom: 18 }}><Icon name="sparkles" size={11} /> Free to start · paid only for recruiters</Badge>
        <h1 style={{ margin: '0 0 14px', fontFamily: 'var(--font-display)', fontSize: 58, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.02 }}>Choose your journey</h1>
        <p style={{ margin: '0 auto', maxWidth: 540, fontFamily: 'var(--font-body)', fontSize: 17, lineHeight: 1.6, color: 'var(--text-secondary)' }}>
          One coach, three paths. Score your fit, prep to win, and land the role — then pay it forward for the next person in line.
        </p>
      </section>

      <section style={{ display: 'flex', gap: 22, justifyContent: 'center', alignItems: 'stretch', padding: '20px 36px', flexWrap: 'wrap' }}>
        {JOURNEYS.map((j, i) => <JourneyCard key={j.persona} j={j} i={i} />)}
      </section>

      <section style={{ maxWidth: 880, margin: '40px auto 70px', padding: '0 36px' }}>
        <div style={{ background: 'var(--surface-tint)', border: '1px solid var(--border-tint)', borderRadius: 'var(--radius-lg)', padding: '26px 30px', display: 'flex', alignItems: 'center', gap: 22 }}>
          <span style={{ fontSize: 40, lineHeight: 1 }}>🎉</span>
          <div style={{ flex: 1 }}>
            <h3 style={{ margin: '0 0 5px', fontFamily: 'var(--font-display)', fontSize: 26, color: 'var(--text-tint)' }}>Free until you land the job</h3>
            <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: 14.5, lineHeight: 1.6, color: 'var(--text-tint)', opacity: 0.85 }}>
              Every candidate tool is free — no limits, no paywall. When you get the offer, come back and donate to fund the next person's search. The only paid tier is Recruiter Mode.
            </p>
          </div>
          <Button variant="primary" onClick={onLanded} leftIcon={<span style={{ fontSize: 15 }}>🎉</span>} style={{ whiteSpace: 'nowrap' }}>I landed the job</Button>
        </div>
      </section>

      <NewspaperLip onOpen={onOpenChronicle} />
    </div>
  )
}

// The cork-board "lip" — bottom-right corner of the Journey page. A post-it
// corner peels back over cork (drag like flipping a page, or click) to open
// The Landing Zone.
function NewspaperLip({ onOpen }) {
  const [drag, setDrag] = React.useState(0)      // 0..1 peel progress
  const [hover, setHover] = React.useState(false)
  const start = React.useRef(null)
  const SIZE = 130
  const THRESHOLD = 90

  function onDown(e) {
    start.current = { x: e.clientX, y: e.clientY }
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch (err) { /* synthetic pointer */ }
  }
  function onMove(e) {
    if (!start.current) return
    const d = Math.max(start.current.x - e.clientX, start.current.y - e.clientY)
    setDrag(Math.max(0, Math.min(1, d / THRESHOLD)))
  }
  function onUp() {
    if (drag >= 1) onOpen()
    else if (drag < 0.08 && start.current) onOpen() // simple click also opens
    start.current = null
    setDrag(0)
  }

  const peel = drag * 46 + (hover && !drag ? 10 : 0)
  return (
    <div
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      title="Peel open The Landing Zone"
      style={{ position: 'fixed', right: 0, bottom: 0, width: SIZE + peel, height: SIZE + peel, zIndex: 45, cursor: 'grab', touchAction: 'none', userSelect: 'none' }}
    >
      {/* Revealed cork board under the fold */}
      <div style={{ position: 'absolute', inset: 0, background: '#b98d5e', backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='c'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.72 0 0 0 0 0.55 0 0 0 0 0.38 0 0 0 0.55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23c)'/%3E%3C/svg%3E\")", clipPath: 'polygon(100% 0, 100% 100%, 0 100%)', boxShadow: 'inset 2px 2px 10px rgba(0,0,0,0.35)', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', right: 2, bottom: 8, width: 86, padding: '9px 8px 10px', background: '#fefce8', borderRadius: 2, boxShadow: '0 3px 8px rgba(0,0,0,0.3)', transform: 'rotate(-45deg) translate(6px, 2px)', transformOrigin: 'bottom right', textAlign: 'center' }}>
          <span style={{ position: 'absolute', top: -5, left: '50%', transform: 'translateX(-50%)', width: 11, height: 11, borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #ff7a70, #c0271d 65%, #6d120c)', boxShadow: '0 2px 3px rgba(0,0,0,0.35)' }} />
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 700, color: '#2c1f14', lineHeight: 1.1, whiteSpace: 'nowrap' }}>The Landing Zone</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 9.5, color: '#8c7556', whiteSpace: 'nowrap', marginTop: 2 }}>they landed — pin yours next ✎</div>
        </div>
      </div>
      {/* The peeling post-it corner */}
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(315deg, #f3e9b6 0%, #fdf7d8 45%, #fffef2 50%, var(--bg-page) 50.5%)', clipPath: `polygon(100% 0, 100% ${peel}%, ${peel}% 100%, 0 100%)`, filter: 'drop-shadow(-4px -4px 8px rgba(0,0,0,0.25))', transition: start.current ? 'none' : 'clip-path 0.28s var(--ease-out)' }} />
    </div>
  )
}
window.Landing = Landing
