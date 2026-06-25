import { Component } from 'react'

// App-wide safety net: a render crash anywhere shows a recovery screen instead
// of a blank page, with a one-click reset that clears local state and reloads.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    // Surface it in the console for debugging.
    console.error('App crashed:', error, info)
  }

  reset = () => {
    // Clear the data most likely to be at fault (route + saved analyses),
    // keeping theme/language preferences intact, then reload.
    try {
      localStorage.removeItem('cc_route')
      localStorage.removeItem('career_coach_analyses')
    } catch {}
    window.location.reload()
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div
        style={{
          minHeight: '100vh', display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', gap: 18, padding: 24, textAlign: 'center',
          background: 'var(--bg-page)',
          backgroundImage: 'radial-gradient(circle, var(--bg-page-dot) 1px, transparent 1px)',
          backgroundSize: 'var(--dot-grid-size, 22px) var(--dot-grid-size, 22px)',
          color: 'var(--text-primary)',
        }}
      >
        <div className="flex items-center justify-center" style={{ width: 56, height: 56, borderRadius: 'var(--radius-md, 8px)', background: '#fbbf24', color: '#2c1f14', fontFamily: 'Caveat, cursive', fontWeight: 700, fontSize: 26 }}>CC</div>
        <h1 style={{ margin: 0, fontFamily: 'Caveat, cursive', fontSize: 34, fontWeight: 700 }}>Something tripped us up</h1>
        <p style={{ margin: 0, maxWidth: 460, fontSize: 15, lineHeight: 1.6, color: 'var(--text-secondary)' }}>
          One of your saved items couldn’t be opened. Resetting clears the active job board (your theme and sign-in stay) and reloads — your synced analyses come back if you’re signed in.
        </p>
        <pre style={{ maxWidth: 520, overflow: 'auto', fontSize: 11, color: 'var(--text-muted)', opacity: 0.8, margin: 0 }}>{String(this.state.error?.message || this.state.error)}</pre>
        <button
          onClick={this.reset}
          style={{ padding: '12px 22px', borderRadius: 'var(--radius-lg, 12px)', border: 'none', cursor: 'pointer', background: 'var(--accent)', color: 'var(--accent-contrast)', fontSize: 15, fontWeight: 600 }}
        >
          Reset &amp; reload
        </button>
      </div>
    )
  }
}
