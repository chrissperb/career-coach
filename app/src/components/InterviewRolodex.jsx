import { useState, useEffect, useMemo } from 'react'
import { X, ChevronLeft, ChevronRight, Trash2, Clock, Calendar, MessageSquare, Video, ExternalLink } from 'lucide-react'
import { loadInterviews, syncInterviews, removeInterview } from '../lib/interviews.js'
import { useLang } from '../i18n.jsx'

const fmtDate = ms => new Date(ms).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
const fmtDur = s => `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`
const initials = n => (n || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

// Try real logos before falling back to initials: Clearbit (full + first word),
// then Google favicons (which resolve for almost any domain).
function logoCandidates(company) {
  const words = (company || '').toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const domains = [...new Set([words.join(''), words[0]])].map(d => `${d}.com`)
  return [
    ...domains.map(d => `https://logo.clearbit.com/${d}`),
    ...domains.map(d => `https://www.google.com/s2/favicons?domain=${d}&sz=128`),
  ]
}

function Logo({ company }) {
  const cands = useMemo(() => logoCandidates(company), [company])
  const [idx, setIdx] = useState(0)
  const url = cands[idx]
  return (
    <div className="w-11 h-11 rounded-lg overflow-hidden flex items-center justify-center shrink-0 text-sm font-bold text-white"
      style={{ background: 'linear-gradient(135deg,#6366f1,#0ea5e9)' }}>
      {url
        ? <img src={url} alt="" className="w-full h-full object-contain bg-white" onError={() => setIdx(i => i + 1)} />
        : <span>{initials(company)}</span>}
    </div>
  )
}

export default function InterviewRolodex({ onClose }) {
  const { t } = useLang()
  const [items, setItems] = useState(() => loadInterviews())
  const [i, setI] = useState(0)
  const [showTranscript, setShowTranscript] = useState(false)

  useEffect(() => { syncInterviews().then(setItems).catch(() => {}) }, [])
  useEffect(() => { if (i >= items.length) setI(Math.max(0, items.length - 1)) }, [items, i])

  const total = items.length
  const go = d => { setShowTranscript(false); setI(x => (x + d + total) % total) }
  const cur = items[i]

  async function del() { setItems(await removeInterview(cur.id)) }

  return (
    <div className="fixed inset-0 z-50 bg-surface-900/95 backdrop-blur-sm flex flex-col">
      <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-slate-700/50 shrink-0">
        <div className="flex items-center gap-2">
          <Video className="w-5 h-5 text-indigo-400" />
          <h2 className="text-slate-100" style={{ fontFamily: 'Caveat, cursive', fontSize: '26px', fontWeight: 700 }}>{t('Interview Tracker')}</h2>
          {total > 0 && <span className="text-xs text-slate-500">{i + 1} / {total}</span>}
        </div>
        <button onClick={onClose} aria-label={t('Close')} title="Esc"
          className="w-9 h-9 rounded-full bg-surface-800 border border-slate-700/60 text-slate-400 hover:text-slate-100 flex items-center justify-center"><X className="w-5 h-5" /></button>
      </div>

      <div className="flex-1 overflow-y-auto flex items-center justify-center p-6">
        {total === 0 ? (
          <div className="text-center text-slate-400 max-w-sm">
            <Video className="w-10 h-10 mx-auto mb-3 opacity-50" />
            <p className="text-sm">{t('No saved interviews yet. In Live Interview Mode, tap “Pin” to save a session here — with the date, length, company, and a snapshot from your camera.')}</p>
          </div>
        ) : (
          <div className="flex items-center gap-3 w-full max-w-3xl">
            <button onClick={() => go(-1)} className="shrink-0 w-9 h-9 rounded-full bg-surface-800 border border-slate-700/60 text-slate-400 hover:text-slate-100 flex items-center justify-center"><ChevronLeft className="w-5 h-5" /></button>

            {/* Stack-of-cards: faux backs peek behind the active (flipping) card */}
            <div className="flex-1 min-w-0 relative" style={{ perspective: '1500px', minHeight: '252px' }}>
              <div className="absolute left-3 right-3 top-3 bottom-0 rounded-2xl bg-surface-800 border border-slate-700/40" style={{ transform: 'translateY(12px) scale(.95)', opacity: 0.45 }} />
              <div className="absolute left-1.5 right-1.5 top-1.5 bottom-0 rounded-2xl bg-surface-800 border border-slate-700/50" style={{ transform: 'translateY(6px) scale(.975)', opacity: 0.7 }} />

            {/* Rolodex card — photo left, details right, flips on browse */}
            <div key={i} className="rolodex-flip relative flex rounded-2xl overflow-hidden border border-slate-700/60 bg-surface-800 shadow-2xl" style={{ minHeight: '240px' }}>
              <div className="w-2/5 shrink-0 bg-surface-900 flex items-center justify-center overflow-hidden">
                {cur.snapshot
                  ? <img src={cur.snapshot} alt="" className="w-full h-full object-cover" />
                  : <Video className="w-12 h-12 text-slate-600" />}
              </div>
              <div className="flex-1 min-w-0 p-4 flex flex-col">
                <div className="flex items-center gap-2.5">
                  <Logo company={cur.company} />
                  <div className="min-w-0">
                    <div className="text-base font-semibold text-slate-100 leading-tight truncate">{cur.company || t('Interview')}</div>
                    <div className="text-xs text-slate-400 truncate">{cur.jobTitle}</div>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-400 mt-3">
                  <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> {fmtDate(cur.date)}</span>
                  <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> {fmtDur(cur.durationSec || 0)}</span>
                </div>
                {cur.candidateName && <div className="text-xs text-slate-500 mt-1">{cur.candidateName}</div>}
                {cur.jobUrl && (
                  <a href={cur.jobUrl} target="_blank" rel="noopener noreferrer"
                    className="text-xs text-indigo-300 hover:text-indigo-200 inline-flex items-center gap-1.5 mt-1 w-fit"
                    title={t('Open the original job posting')}>
                    <ExternalLink className="w-3.5 h-3.5" /> {t('View posting')}
                  </a>
                )}

                {showTranscript ? (
                  <div className="flex-1 overflow-y-auto mt-3 space-y-2 border-t border-slate-700/50 pt-3 pr-1">
                    {cur.transcript.map((mtxt, k) => (
                      <div key={k} className="text-xs">
                        <span className="font-semibold" style={{ color: mtxt.role === 'user' ? '#818cf8' : '#94a3b8' }}>{mtxt.role === 'user' ? t('You') : t('Interviewer')}: </span>
                        <span className="text-slate-300 whitespace-pre-wrap">{mtxt.content}</span>
                      </div>
                    ))}
                  </div>
                ) : <div className="flex-1" />}

                <div className="flex items-center justify-between mt-3">
                  {cur.transcript?.length > 0 ? (
                    <button onClick={() => setShowTranscript(v => !v)} className="text-xs text-indigo-300 hover:text-indigo-200 inline-flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5" /> {showTranscript ? t('Hide transcript') : t('View transcript')}
                    </button>
                  ) : <span />}
                  <button onClick={del} aria-label={t('Delete')} className="text-slate-500 hover:text-rose-400"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            </div>
            </div>

            <button onClick={() => go(1)} className="shrink-0 w-9 h-9 rounded-full bg-surface-800 border border-slate-700/60 text-slate-400 hover:text-slate-100 flex items-center justify-center"><ChevronRight className="w-5 h-5" /></button>
          </div>
        )}
      </div>
    </div>
  )
}
