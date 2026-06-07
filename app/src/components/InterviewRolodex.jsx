import { useState, useEffect } from 'react'
import { X, ChevronLeft, ChevronRight, Trash2, Clock, Calendar, MessageSquare, Video } from 'lucide-react'
import { loadInterviews, syncInterviews, removeInterview } from '../lib/interviews.js'
import { useLang } from '../i18n.jsx'

const fmtDate = ms => new Date(ms).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
const fmtDur = s => `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`
const initials = n => (n || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

function Logo({ company, logo }) {
  const [failed, setFailed] = useState(!logo)
  return (
    <div className="w-10 h-10 rounded-lg overflow-hidden flex items-center justify-center shrink-0 text-sm font-bold text-white"
      style={{ background: 'linear-gradient(135deg,#6366f1,#0ea5e9)' }}>
      {!failed
        ? <img src={logo} alt="" className="w-full h-full object-contain bg-white" onError={() => setFailed(true)} />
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
          <div className="flex items-center gap-3 w-full max-w-2xl">
            <button onClick={() => go(-1)} className="shrink-0 w-9 h-9 rounded-full bg-surface-800 border border-slate-700/60 text-slate-400 hover:text-slate-100 flex items-center justify-center"><ChevronLeft className="w-5 h-5" /></button>

            <div className="flex-1 min-w-0">
              {/* Rolodex card */}
              <div className="rounded-2xl overflow-hidden border border-slate-700/60 bg-surface-800 shadow-2xl">
                <div className="relative aspect-video bg-surface-900 flex items-center justify-center">
                  {cur.snapshot
                    ? <img src={cur.snapshot} alt="" className="w-full h-full object-cover" />
                    : <Video className="w-12 h-12 text-slate-600" />}
                  <div className="absolute top-3 left-3 flex items-center gap-2 bg-black/45 rounded-lg px-2 py-1.5 backdrop-blur-sm">
                    <Logo company={cur.company} logo={cur.logo} />
                    <div className="text-white">
                      <div className="text-sm font-semibold leading-tight">{cur.company || t('Interview')}</div>
                      <div className="text-[11px] opacity-80">{cur.jobTitle}</div>
                    </div>
                  </div>
                </div>
                <div className="p-4 flex items-center justify-between text-slate-300">
                  <div className="flex items-center gap-4 text-xs">
                    <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> {fmtDate(cur.date)}</span>
                    <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> {fmtDur(cur.durationSec || 0)}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    {cur.transcript?.length > 0 && (
                      <button onClick={() => setShowTranscript(v => !v)} className="text-xs text-indigo-300 hover:text-indigo-200 inline-flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5" /> {showTranscript ? t('Hide transcript') : t('View transcript')}
                      </button>
                    )}
                    <button onClick={del} aria-label={t('Delete')} className="text-slate-500 hover:text-rose-400"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
                {showTranscript && (
                  <div className="max-h-64 overflow-y-auto px-4 pb-4 space-y-2 border-t border-slate-700/50 pt-3">
                    {cur.transcript.map((mtxt, k) => (
                      <div key={k} className="text-xs">
                        <span className="font-semibold" style={{ color: mtxt.role === 'user' ? '#818cf8' : '#94a3b8' }}>{mtxt.role === 'user' ? t('You') : t('Interviewer')}: </span>
                        <span className="text-slate-300 whitespace-pre-wrap">{mtxt.content}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <button onClick={() => go(1)} className="shrink-0 w-9 h-9 rounded-full bg-surface-800 border border-slate-700/60 text-slate-400 hover:text-slate-100 flex items-center justify-center"><ChevronRight className="w-5 h-5" /></button>
          </div>
        )}
      </div>
    </div>
  )
}
