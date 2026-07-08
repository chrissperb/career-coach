// The Engine Room — a public, read-only transparency dashboard. Opens the books
// on Career Coach's pay-it-forward model: who's visiting, what the engine is
// doing, how much of the founder's API credit is left (the Tank — the emotional
// hero), and the donations that refilled it. All from one pre-aggregated payload;
// numbers refresh ~every 45 min (living, not real-time). EN/PT via the host lang.
function EngineRoom({ onClose, loading = false }) {
  const { Icon } = window.CareerCoach20_a155a5
  const E = window.CC_SEED.engine

  React.useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // Odometer that counts up on mount (workshop tally feel, not a live tick).
  function useCountUp(target, ms = 1100) {
    const [n, setN] = React.useState(0)
    React.useEffect(() => {
      if (loading) return
      let raf, start
      const step = t => { start ??= t; const p = Math.min(1, (t - start) / ms); setN(Math.round((1 - Math.pow(1 - p, 3)) * target)); if (p < 1) raf = requestAnimationFrame(step) }
      raf = requestAnimationFrame(step)
      return () => cancelAnimationFrame(raf)
    }, [target])
    return n
  }

  const remaining = Math.max(0, E.tank.funded - E.tank.spent)
  const pct = Math.round((remaining / E.tank.funded) * 100)
  const tankState = E.tank.lastRefill ? 'refilled' : pct >= 40 ? 'healthy' : pct >= 15 ? 'low' : 'critical'

  const Panel = ({ children, style }) => (
    <div style={{ background: 'var(--surface-card)', border: '1px solid var(--border-card)', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-card)', padding: 22, ...style }}>{children}</div>
  )
  const Kicker = ({ children }) => <p style={{ margin: '0 0 4px', fontFamily: 'var(--font-body)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.09em', color: 'var(--text-muted)' }}>{children}</p>
  const H = ({ children }) => <h2 style={{ margin: '0 0 16px', fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>{children}</h2>
  const Shimmer = ({ w = '100%', h = 14, r = 6 }) => <span style={{ display: 'inline-block', width: w, height: h, borderRadius: r, background: 'linear-gradient(90deg, var(--track), var(--surface-input), var(--track))', backgroundSize: '200% 100%', animation: 'cc-shimmer 1.3s linear infinite' }} />

  const barMax = Math.max(...E.work.daily)

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 80, overflowY: 'auto', background: 'var(--bg-page)', backgroundImage: 'radial-gradient(circle, var(--bg-page-dot) 1px, transparent 1px)', backgroundSize: 'var(--dot-grid-size) var(--dot-grid-size)' }}>
      {/* Top bar */}
      <div style={{ position: 'sticky', top: 0, zIndex: 5, background: 'var(--bg-header)', borderBottom: '2px solid var(--border-header)', padding: '13px 26px', display: 'flex', alignItems: 'center', gap: 14 }}>
        <div className="cc-believe" style={{ width: 32, height: 32, borderRadius: 'var(--radius-sm)', background: '#fbbf24', color: '#2c1f14', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>CC</div>
        <div style={{ lineHeight: 1.1 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: '#fef9ec' }}>The Engine Room</div>
          <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: '#c89a64' }}>the books, open · pay it forward · #AIforGood</div>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-body)', fontSize: 11.5, color: '#c89a64' }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#4ade80', boxShadow: '0 0 0 0 rgba(74,222,128,0.6)', animation: 'cc-pulse 2.4s ease-out infinite' }} />
            {loading ? 'refreshing…' : `as of ${E.updatedAt}`}
          </span>
          <button onClick={onClose} aria-label="Close" style={{ width: 34, height: 34, borderRadius: '50%', border: '1px solid var(--border-header)', background: 'var(--bg-header-nav)', color: '#c89a64', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="x" size={17} /></button>
        </div>
      </div>

      <div style={{ maxWidth: 1080, margin: '0 auto', padding: '26px 24px 80px', display: 'flex', flexDirection: 'column', gap: 18 }}>

        {/* ── THE TANK (hero) ── */}
        <Panel style={{ padding: 0, overflow: 'hidden', border: '1px solid var(--border-tint)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, 300px) 1fr', gap: 0 }}>
            {/* Brass-lamp fuel gauge */}
            <div style={{ position: 'relative', background: 'radial-gradient(circle at 40% 30%, #3a2a1a, #1c1410 80%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 26, minHeight: 240 }}>
              <TankLamp pct={loading ? 0 : pct} state={tankState} loading={loading} />
            </div>            {/* Readout */}
            <div style={{ padding: '26px 28px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <Kicker>The tank · founder's API credit</Kicker>
              {loading ? <Shimmer w="70%" h={40} /> : (
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: 52, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>${remaining.toFixed(2)}</span>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: 24, color: 'var(--text-secondary)' }}>of ${E.tank.funded.toFixed(2)} still in the tank</span>
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '14px 0 6px' }}>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', padding: '3px 9px', borderRadius: 99, ...({
                  healthy: { background: '#dcfce7', color: '#166534' }, refilled: { background: '#dcfce7', color: '#166534' },
                  low: { background: '#fef3c7', color: '#92400e' }, critical: { background: '#fee2e2', color: '#991b1b' },
                })[tankState] }}>
                  {{ healthy: '⛽ Running healthy', low: '⚠️ Getting low', critical: '🪫 Nearly dry', refilled: '🎉 Just refilled' }[tankState]}
                </span>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--text-muted)' }}>estimated</span>
              </div>
              <p style={{ margin: '6px 0 0', fontFamily: 'var(--font-body)', fontSize: 13.5, lineHeight: 1.6, color: 'var(--text-secondary)', maxWidth: 460 }}>
                Every analysis, résumé and mock interview runs on this. When it runs dry, the engine pauses — until someone who landed a job fills it back up.
              </p>
            </div>
          </div>
        </Panel>

        {/* ── row: who's visiting + what the engine is doing ── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
          {/* Who's visiting */}
          <Panel>
            <H>Who's visiting</H>
            <div style={{ display: 'flex', gap: 20, marginBottom: 18 }}>
              {[['today', E.visitors.today], ['this week', E.visitors.week]].map(([label, val]) => (
                <div key={label}>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 38, fontWeight: 700, color: 'var(--accent-hover)', lineHeight: 1 }}>{loading ? <Shimmer w={70} h={34} /> : useCountUp(val).toLocaleString()}</div>
                  <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>visitors {label}</div>
                </div>
              ))}
            </div>
            <Kicker>Top countries</Kicker>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginBottom: 16 }}>
              {(loading ? [] : E.visitors.countries).map(c => (
                <div key={c.code} style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <span style={{ fontSize: 16 }}>{c.flag}</span>
                  <span style={{ width: 118, fontFamily: 'var(--font-body)', fontSize: 12.5, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</span>
                  <span style={{ flex: 1, height: 8, borderRadius: 99, background: 'var(--track)', overflow: 'hidden' }}><span style={{ display: 'block', height: '100%', width: c.pct + '%', background: 'linear-gradient(90deg,#d97706,#fbbf24)', borderRadius: 99 }} /></span>
                  <span style={{ width: 30, textAlign: 'right', fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>{c.pct}%</span>
                </div>
              ))}
              {loading && [0,1,2,3].map(i => <Shimmer key={i} h={12} />)}
            </div>
            <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 130 }}>
                <Kicker>Came from</Kicker>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {E.visitors.referrers.map(r => (
                    <span key={r.label} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 9px', borderRadius: 99, background: 'var(--surface-input)', border: '1px solid var(--border-input)', fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-secondary)' }}>
                      <Icon name={r.icon} size={12} /> {r.label} <strong style={{ color: 'var(--text-primary)' }}>{r.pct}%</strong>
                    </span>
                  ))}
                </div>
              </div>
              <div style={{ minWidth: 120 }}>
                <Kicker>On</Kicker>
                <div style={{ display: 'flex', height: 10, borderRadius: 99, overflow: 'hidden', width: 130 }}>
                  <span style={{ width: E.visitors.devices.mobile + '%', background: '#d97706' }} title="Mobile" />
                  <span style={{ width: E.visitors.devices.desktop + '%', background: '#2563eb' }} title="Desktop" />
                  <span style={{ width: E.visitors.devices.tablet + '%', background: '#16a34a' }} title="Tablet" />
                </div>
                <div style={{ display: 'flex', gap: 10, marginTop: 6, fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--text-muted)' }}>
                  <span>📱 {E.visitors.devices.mobile}%</span><span>💻 {E.visitors.devices.desktop}%</span>
                </div>
              </div>
            </div>
          </Panel>

          {/* What the engine is doing */}
          <Panel>
            <H>What the engine's doing</H>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 18 }}>
              {[['Analyses scored', E.work.totals.analyses, 'compass'], ['Résumés built', E.work.totals.resumes, 'file-text'], ['Websites built', E.work.totals.websites, 'globe'], ['Interviews practiced', E.work.totals.interviews, 'mic']].map(([label, val, icon]) => (
                <div key={label} style={{ padding: '12px 14px', borderRadius: 'var(--radius-md)', background: 'var(--surface-input)', border: '1px solid var(--border-input)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}><Icon name={icon} size={14} color="var(--accent)" /><span style={{ fontFamily: 'var(--font-body)', fontSize: 11.5, color: 'var(--text-muted)' }}>{label}</span></div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>{loading ? <Shimmer w={60} h={26} /> : useCountUp(val).toLocaleString()}</div>
                </div>
              ))}
            </div>
            <Kicker>Analyses scored / day · since Mar 9, 2026</Kicker>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 64, marginBottom: 8 }}>
              {(loading ? [] : E.work.daily).map((v, i) => (
                <span key={i} title={v + ' analyses'} style={{ flex: 1, height: (v / barMax * 100) + '%', minHeight: 3, borderRadius: '2px 2px 0 0', background: i === E.work.daily.length - 1 ? 'var(--accent-hover)' : 'var(--track)', transition: 'height 0.5s var(--ease-out)' }} />
              ))}
              {loading && <Shimmer h={60} />}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 12px', borderRadius: 'var(--radius-md)', background: 'var(--surface-tint)', border: '1px solid var(--border-tint)' }}>
              <span style={{ fontSize: 15 }}>🔥</span>
              <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-tint)' }}><strong>{loading ? '—' : (E.work.tokensBurned / 1e6).toFixed(0)}M</strong> tokens burned keeping the lights on</span>
            </div>
          </Panel>
        </div>

        {/* ── The fuel that came back (donations) — cork board rhyme ── */}
        <Panel style={{ background: '#b98d5e', backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='c'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.72 0 0 0 0 0.55 0 0 0 0 0.38 0 0 0 0.55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23c)'/%3E%3C/svg%3E\")", border: '1px solid #8a6a45', boxShadow: 'inset 0 2px 14px rgba(0,0,0,0.35), var(--shadow-card)' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, color: '#2c1f14', lineHeight: 1 }}>The fuel that came back</h2>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 16, color: '#5c3d20' }}>the tank remembers who filled it</span>
          </div>
          {loading ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px,1fr))', gap: 16 }}>{[0,1,2].map(i => <div key={i} style={{ height: 120, borderRadius: 2, background: 'rgba(255,255,255,0.35)' }} />)}</div>
          ) : E.donations.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px 20px', background: '#fefce8', borderRadius: 3, transform: 'rotate(-0.6deg)', maxWidth: 380, margin: '0 auto', boxShadow: 'var(--shadow-postit)' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700, color: '#78350f' }}>The tank remembers who filled it.</div>
              <p style={{ margin: '6px 0 0', fontFamily: 'var(--font-body)', fontSize: 13, color: '#92400e' }}>No drops yet — land a job on Career Coach and you could be the first to fuel the next person's search.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 18 }}>
              {E.donations.map((d, i) => {
                const tint = ['#fefce8', '#f0fdf4', '#eff6ff', '#fdf4ff'][i % 4]
                const ink = ['#78350f', '#166534', '#1e40af', '#581c87'][i % 4]
                const rot = [-2, 1.5, -1, 2][i % 4]
                return (
                  <div key={i} style={{ position: 'relative', background: tint, borderRadius: 2, padding: '20px 16px 14px', transform: `rotate(${rot}deg)`, boxShadow: '0 6px 14px rgba(0,0,0,0.3)' }}>
                    <span style={{ position: 'absolute', top: -7, left: '50%', transform: 'translateX(-50%)', width: 13, height: 13, borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #ff7a70, #c0271d 65%, #6d120c)', boxShadow: '0 2px 3px rgba(0,0,0,0.35)' }} />
                    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                      <span style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, color: ink }}>{d.name}</span>
                      <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 800, color: ink }}>${d.amount}</span>
                    </div>
                    {d.quote && <p style={{ margin: '6px 0 0', fontFamily: 'var(--font-display)', fontSize: 16, lineHeight: 1.35, color: ink, opacity: 0.85 }}>“{d.quote}”</p>}
                    <div style={{ marginTop: 8, fontFamily: 'var(--font-body)', fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '0.08em', color: ink, opacity: 0.55 }}>{d.when}</div>
                  </div>
                )
              })}
            </div>
          )}
        </Panel>

        <p style={{ textAlign: 'center', fontFamily: 'var(--font-body)', fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.6, maxWidth: 520, margin: '4px auto 0' }}>
          Every number here is public and pre-aggregated — no personal data ever reaches this page. Figures are estimates, refreshed about every {E.cadenceMin} minutes.
        </p>
      </div>
    </div>
  )
}

// The Tank — a brass genie-lamp fuel gauge. Fill level = remaining credit.
function TankLamp({ pct, state, loading }) {
  const fillColor = state === 'critical' ? '#dc2626' : state === 'low' ? '#f59e0b' : '#4ade80'
  const clipId = 'tankfill'
  return (
    <div style={{ position: 'relative', width: 210, textAlign: 'center' }}>
      <svg viewBox="0 0 200 130" width="100%" aria-hidden="true" style={{ filter: 'drop-shadow(0 6px 14px rgba(0,0,0,0.5))' }}>
        <defs>
          <linearGradient id="brassBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffe08a" /><stop offset="0.5" stopColor="#f2b945" /><stop offset="1" stopColor="#9c6f24" />
          </linearGradient>
          <clipPath id={clipId}><path d="M32 74 C32 52 64 44 100 44 C140 44 176 52 176 70 C176 92 148 104 100 104 C60 104 32 100 32 74 Z" /></clipPath>
        </defs>
        {/* glass belly background */}
        <path d="M32 74 C32 52 64 44 100 44 C140 44 176 52 176 70 C176 92 148 104 100 104 C60 104 32 100 32 74 Z" fill="#2a1d12" stroke="#7a531c" strokeWidth="2.5" />
        {/* fuel fill (clipped, rises with pct) */}
        <g clipPath={`url(#${clipId})`}>
          <rect x="0" y={104 - (pct / 100) * 60} width="200" height="80" fill={fillColor} opacity="0.9" style={{ transition: 'y 1.1s var(--ease-out), fill 0.4s ease' }} />
          <rect x="0" y={104 - (pct / 100) * 60} width="200" height="6" fill="#fff" opacity="0.35" style={{ transition: 'y 1.1s var(--ease-out)' }} />
        </g>
        {/* brass rim + spout + lid + handle */}
        <path d="M32 74 C32 52 64 44 100 44 C140 44 176 52 176 70 C176 92 148 104 100 104 C60 104 32 100 32 74 Z" fill="none" stroke="url(#brassBody)" strokeWidth="6" />
        <ellipse cx="98" cy="44" rx="26" ry="7" fill="#f2b945" stroke="#7a531c" strokeWidth="2" />
        <circle cx="98" cy="30" r="6" fill="#ffe08a" stroke="#7a531c" strokeWidth="2" />
        <path d="M176 66 C196 60 202 46 196 36 L186 40 C188 50 182 58 172 60 Z" fill="url(#brassBody)" stroke="#7a531c" strokeWidth="2" />
        <path d="M30 68 C6 66 8 100 30 96" fill="none" stroke="#9c6f24" strokeWidth="6" strokeLinecap="round" />
        {/* flame at spout when healthy */}
        {!loading && state !== 'critical' && (
          <g style={{ transformOrigin: '196px 34px', animation: 'cc-genieGlow 2.2s ease-in-out infinite' }}>
            <path d="M196 22 C200 28 200 34 196 36 C192 34 192 28 196 22 Z" fill="#fbbf24" />
          </g>
        )}
      </svg>
      <div style={{ marginTop: 10, fontFamily: 'var(--font-display)', fontSize: 34, fontWeight: 700, color: '#fef9ec', lineHeight: 1 }}>{loading ? '··' : pct + '%'}</div>
      <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: '#c89a64', letterSpacing: '0.04em' }}>in the tank</div>
    </div>
  )
}
window.EngineRoom = EngineRoom
