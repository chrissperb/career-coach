import { useState, useEffect } from 'react'
import { Compass, X, Sparkles, ArrowRight } from 'lucide-react'
import { useLang } from '../i18n.jsx'

export const COMPANION_FLAG = 'cc_companion'        // 'true' | 'false' | (null = undecided)
const SEEN_KEY = 'cc_companion_seen'                // tabs whose tip the user dismissed

// A gentle, non-blocking guide. Unlike the first-run Tour (a linear, modal
// walkthrough), Companion Mode rides along: as you move between tabs it surfaces
// one contextual "what to do here" tip in the corner. Toggle on/off any time.
const TIPS = {
  analysis: {
    title: 'Reading your match',
    body: 'The gauge is your overall fit. Work each post-it card: adjust the score dots, open a card for resume evidence and talking points, and jot notes — it all saves.',
    cta: 'Then head to Interview Prep →',
  },
  interview: {
    title: 'Prep like the real thing',
    body: 'Pin the smartest questions as cue cards, flip through “Are you ready for this?” to drill the questions coming your way, build your Prep Package dossier, then practice live on camera in Interview Mode.',
    cta: 'Try a live mock interview',
  },
  builder: {
    title: 'Build your résumé & website',
    body: 'Start in the Starting Block: upload your best résumé or pick a saved one, add your LinkedIn or personal site. Choose a layout, color, and whether to tailor to this role, then Generate. The Website Builder on the left turns the same story into a personal site.',
    cta: 'Generate, review, download',
  },
}

function loadSeen() {
  try { return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]')) } catch { return new Set() }
}

// The post-first-run invite, plus the running per-tab coachmark.
export default function Companion({ enabled, activeTab, invite, onDecide, onDismissInvite }) {
  const { t } = useLang()
  const [seen, setSeen] = useState(loadSeen)
  const [closedTab, setClosedTab] = useState(null) // tab whose tip is hidden this render

  // A fresh tab makes its tip eligible again.
  useEffect(() => { setClosedTab(null) }, [activeTab])

  function dismissTip() {
    const next = new Set(seen); next.add(activeTab)
    setSeen(next); setClosedTab(activeTab)
    try { localStorage.setItem(SEEN_KEY, JSON.stringify([...next])) } catch {}
  }

  // ── Invite (shown once, right after the first-run tour) ──
  if (invite) {
    return (
      <div className="fixed bottom-5 right-5 z-[55] w-[340px] max-w-[calc(100vw-2.5rem)] rounded-2xl p-4 shadow-2xl"
        style={{ background: 'var(--bg-card)', border: '1px solid var(--accent)' }}>
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}>
            <Compass className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 style={{ fontFamily: 'Caveat, cursive', fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)' }}>{t('Want a guide along the way?')}</h3>
            <p className="text-sm mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {t('Companion Mode rides along and points out what to do on each screen — your first full job-prep run, step by step. Turn it off any time from the header.')}
            </p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 mt-3">
          <button onClick={() => { onDecide?.(false); onDismissInvite?.() }} className="text-xs font-medium px-3 py-2 rounded-lg transition-colors hover:opacity-80" style={{ color: 'var(--text-secondary)' }}>
            {t('Maybe later')}
          </button>
          <button onClick={() => { onDecide?.(true); onDismissInvite?.() }} className="inline-flex items-center gap-1.5 text-sm font-semibold px-3.5 py-2 rounded-lg transition-all hover:opacity-90" style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}>
            <Sparkles className="w-4 h-4" /> {t('Turn on Companion Mode')}
          </button>
        </div>
      </div>
    )
  }

  // ── Running coachmark ──
  if (!enabled) return null
  const tip = TIPS[activeTab]
  if (!tip || seen.has(activeTab) || closedTab === activeTab) return null

  return (
    <div className="fixed bottom-5 right-5 z-[55] w-[320px] max-w-[calc(100vw-2.5rem)] rounded-2xl p-4 shadow-2xl companion-pop"
      style={{ background: 'var(--bg-card)', border: '1px solid var(--accent)' }}>
      <div className="flex items-start gap-2.5">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}>
          <Compass className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 style={{ fontFamily: 'Caveat, cursive', fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)' }}>{t(tip.title)}</h3>
            <button onClick={dismissTip} aria-label={t('Dismiss tip')} className="shrink-0" style={{ color: 'var(--text-muted)' }}>
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-sm mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{t(tip.body)}</p>
          {tip.cta && (
            <p className="text-xs mt-2 inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--accent)' }}>
              <ArrowRight className="w-3.5 h-3.5" /> {t(tip.cta)}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
