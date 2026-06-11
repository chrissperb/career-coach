import { useState, useEffect, useMemo } from 'react'
import { Mail, X, Plus, Trash2, Copy, Check, Download, RefreshCw, Loader2, Sparkles, ChevronRight, Linkedin, Building2 } from 'lucide-react'
import { chat, prepPackageSystemPrompt } from '../lib/api.js'
import { IS_LOCAL, TRIAL_URL } from '../config.js'
import { useSettings } from '../settings.jsx'
import { useLang } from '../i18n.jsx'

const ROLES = ['Recruiter', 'Hiring Manager', 'Team Lead', 'Panel Interviewer', 'Skip-level / Bar Raiser', 'Other']
const pkgKey = id => `prep_pkg_${id}`
const peopleKey = id => `prep_people_${id}`

// "linkedin.com/in/cecilia-zeppa-1234" → "Cecilia Zeppa"
function nameFromLinkedIn(url) {
  if (!url) return ''
  const m = url.match(/\/in\/([^/?#]+)/i)
  if (!m) return ''
  return decodeURIComponent(m[1])
    .replace(/-+[0-9a-f]{3,}$/i, '')
    .replace(/-/g, ' ')
    .trim()
    .replace(/\b\w/g, c => c.toUpperCase())
}

// "https://www.altria.com/about" → "Altria"
function nameFromDomain(url) {
  if (!url) return ''
  try {
    const u = /^https?:\/\//i.test(url) ? url : `https://${url}`
    const core = new URL(u).hostname.replace(/^www\./, '').split('.')[0]
    return core.replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
  } catch { return '' }
}

function loadPeople(id) {
  try {
    const v = JSON.parse(localStorage.getItem(peopleKey(id)) || 'null')
    if (Array.isArray(v) && v.length) return v
  } catch {}
  return [{ url: '', role: 'Recruiter' }, { url: '', role: 'Hiring Manager' }]
}

// ── Tiny Markdown renderer (headings / bullets / bold) for the package view ──
function renderInline(text) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((p, i) =>
    /^\*\*[^*]+\*\*$/.test(p) ? <strong key={i} className="text-slate-100">{p.slice(2, -2)}</strong> : <span key={i}>{p}</span>)
}
function Markdown({ text }) {
  const lines = (text || '').split('\n')
  const out = []
  let list = []
  const flush = () => { if (list.length) { out.push(<ul key={`ul${out.length}`} className="list-disc pl-5 space-y-1 my-2 text-slate-300">{list}</ul>); list = [] } }
  lines.forEach((raw, i) => {
    const line = raw.replace(/\r$/, '')
    const bullet = line.match(/^\s*[-*]\s+(.*)/)
    const numbered = line.match(/^\s*\d+\.\s+(.*)/)
    if (bullet) { list.push(<li key={i}>{renderInline(bullet[1])}</li>); return }
    if (numbered) { list.push(<li key={i}>{renderInline(numbered[1])}</li>); return }
    flush()
    const h = line.match(/^(#{1,6})\s+(.*)/)
    if (h) {
      const lvl = h[1].length, txt = h[2]
      if (lvl <= 1) out.push(<h2 key={i} className="text-xl font-bold text-slate-100 mt-6 mb-2">{renderInline(txt)}</h2>)
      else if (lvl === 2) out.push(<h3 key={i} className="text-base font-semibold text-slate-100 mt-5 mb-1.5 pb-1 border-b border-slate-700/50">{renderInline(txt)}</h3>)
      else out.push(<h4 key={i} className="text-xs font-semibold uppercase tracking-wide text-indigo-300 mt-3 mb-1">{renderInline(txt)}</h4>)
      return
    }
    if (line.trim() === '') { out.push(<div key={i} className="h-2" />); return }
    out.push(<p key={i} className="text-sm leading-relaxed text-slate-300 my-1.5">{renderInline(line)}</p>)
  })
  flush()
  return <div>{out}</div>
}

// ── Landing card: a manila "Special Delivery" envelope ───────────────────────
export function PrepPackageCard({ onOpen }) {
  const { t } = useLang()
  return (
    <button
      onClick={onOpen}
      className="relative w-full max-w-2xl rounded-lg text-left transition-all hover:-translate-y-1"
      style={{ background: 'linear-gradient(160deg,#ecdcb0,#e0c98c)', boxShadow: '0 10px 30px rgba(0,0,0,0.35)', border: '1px solid #cdb277' }}
    >
      <div className="flex items-center gap-5 p-5 sm:p-6">
        <div className="w-14 h-14 rounded-xl flex items-center justify-center shrink-0" style={{ background: '#5b4423', color: '#ecdcb0' }}>
          <Mail className="w-7 h-7" />
        </div>
        <div className="min-w-0 flex-1">
          <span className="block" style={{ fontFamily: 'Caveat, cursive', fontSize: '26px', fontWeight: 700, color: '#5b4423', lineHeight: 1.1 }}>
            {t('Your Interview Prep Package')}
          </span>
          <span className="block text-sm mt-1" style={{ color: '#7a6033' }}>
            {t('Add who you’re meeting and get a tailored game plan for the panel and the role.')}
          </span>
        </div>
        <span className="hidden sm:inline-flex items-center gap-1 text-xs font-bold shrink-0" style={{ color: '#5b4423' }}>
          {t('Open')} <ChevronRight className="w-4 h-4" />
        </span>
      </div>
      <span
        className="absolute -top-2.5 right-5 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider"
        style={{ transform: 'rotate(-6deg)', color: '#b3261e', border: '2px solid #b3261e', borderRadius: 4, background: 'rgba(255,255,255,0.55)' }}
      >
        {t('Special Delivery')}
      </span>
    </button>
  )
}

const fmtWhen = iso => { try { return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) } catch { return '' } }

// ── Overlay: build the people list, generate, read/copy/download the package ──
// The generated package is persisted ON the analysis (so it's saved, syncs with
// the account, and is shown as-is) and only regenerated when the user edits the
// panel / round and asks for it.
export default function PrepPackage({ analysis, onClose, onOpenSettings, onSave }) {
  const { t } = useLang()
  const { hasKey } = useSettings()
  const canCall = IS_LOCAL || hasKey || !!TRIAL_URL
  const m = analysis.metadata || {}

  const savedPlan = analysis.prepPackage || (() => { try { return localStorage.getItem(pkgKey(analysis.id)) || '' } catch { return '' } })()
  const [people, setPeople] = useState(() => analysis.prepPeople?.length ? analysis.prepPeople : loadPeople(analysis.id))
  const [clients, setClients] = useState(() => analysis.prepClients || [])
  const [notes, setNotes] = useState(analysis.prepNotes || '')
  const [plan, setPlan] = useState(savedPlan)
  const [generatedAt, setGeneratedAt] = useState(analysis.prepGeneratedAt || '')
  const [editing, setEditing] = useState(!savedPlan)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function setPerson(i, patch) { setPeople(prev => prev.map((p, idx) => idx === i ? { ...p, ...patch } : p)) }
  function addPerson() { setPeople(prev => [...prev, { url: '', role: 'Panel Interviewer' }]) }
  function removePerson(i) { setPeople(prev => prev.filter((_, idx) => idx !== i)) }

  function setClient(i, url) { setClients(prev => prev.map((c, idx) => idx === i ? { url } : c)) }
  function addClient() { setClients(prev => [...prev, { url: '' }]) }
  function removeClient(i) { setClients(prev => prev.filter((_, idx) => idx !== i)) }

  async function generate() {
    if (!canCall) { onOpenSettings?.(); return }
    const enriched = people
      .filter(p => p.url.trim() || p.name)
      .map(p => ({ url: p.url.trim(), role: p.role, name: nameFromLinkedIn(p.url) }))
    const enrichedClients = clients
      .filter(c => c.url.trim())
      .map(c => ({ url: c.url.trim(), name: nameFromDomain(c.url) }))
    setLoading(true); setError(''); setPlan(''); setEditing(false)
    try {
      const text = await chat({
        messages: [{ role: 'user', content: 'Generate my interview prep package.' }],
        systemPrompt: prepPackageSystemPrompt(analysis, enriched, notes, enrichedClients),
        onChunk: chunk => setPlan(chunk),
        maxTokens: 4096,
      })
      const when = new Date().toISOString()
      setGeneratedAt(when)
      // Persist on the analysis so it's saved + synced and reused as-is until the
      // user edits the panel and regenerates.
      onSave?.({ ...analysis, prepPackage: text, prepPeople: people, prepClients: clients, prepNotes: notes, prepGeneratedAt: when })
      try {
        localStorage.setItem(pkgKey(analysis.id), text)
        localStorage.setItem(peopleKey(analysis.id), JSON.stringify(people))
      } catch {}
    } catch (err) {
      setError(err.message); setEditing(true)
    } finally {
      setLoading(false)
    }
  }

  function copy() { navigator.clipboard.writeText(plan); setCopied(true); setTimeout(() => setCopied(false), 1600) }
  function download() {
    const blob = new Blob([plan], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Interview Prep - ${(m.jobTitle || 'role')}${m.company ? ' at ' + m.company : ''}.md`.replace(/[\\/:*?"<>|]/g, '')
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="fixed inset-0 z-50 bg-surface-900/95 backdrop-blur-sm flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-slate-700/50 shrink-0">
        <div className="flex items-center gap-2">
          <Mail className="w-5 h-5 text-amber-300" />
          <h2 className="text-slate-100" style={{ fontFamily: 'Caveat, cursive', fontSize: '26px', fontWeight: 700 }}>{t('Interview Prep Package')}</h2>
          <span className="text-xs text-slate-500 hidden sm:inline">· {m.jobTitle} {m.company ? `@ ${m.company}` : ''}</span>
          {plan && !editing && generatedAt && <span className="text-[11px] text-slate-500 hidden md:inline">· {t('saved')} {fmtWhen(generatedAt)}</span>}
        </div>
        <div className="flex items-center gap-2">
          {plan && !editing && !loading && (
            <>
              <button onClick={copy} className="h-9 px-3 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-semibold flex items-center gap-1.5">
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied ? t('Copied') : t('Copy')}
              </button>
              <button onClick={download} className="h-9 px-3 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-semibold flex items-center gap-1.5">
                <Download className="w-4 h-4" /> {t('Download .md')}
              </button>
              <button onClick={() => setEditing(true)} className="h-9 px-3 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-semibold flex items-center gap-1.5">
                <RefreshCw className="w-4 h-4" /> {t('Edit / regenerate')}
              </button>
            </>
          )}
          <button onClick={onClose} aria-label={t('Close')} title="Esc"
            className="w-9 h-9 rounded-full bg-surface-800 border border-slate-700/60 text-slate-400 hover:text-slate-100 flex items-center justify-center"><X className="w-5 h-5" /></button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-6">
        {editing ? (
          <div className="max-w-2xl mx-auto">
            <p className="text-sm text-slate-300 mb-1">{t('Who are you interviewing with?')}</p>
            <p className="text-xs text-slate-500 mb-4">{t('Paste each person’s LinkedIn URL and tag their role. We read the name from the link — we can’t open LinkedIn itself, so add a note if you want it sharper.')}</p>

            <div className="space-y-2.5">
              {people.map((p, i) => {
                const nm = nameFromLinkedIn(p.url)
                return (
                  <div key={i} className="flex items-center gap-2">
                    <div className="flex-1 min-w-0 flex items-center gap-2 rounded-lg bg-surface-800 border border-slate-700/60 px-3 py-2">
                      <Linkedin className="w-4 h-4 text-sky-400 shrink-0" />
                      <input
                        value={p.url}
                        onChange={e => setPerson(i, { url: e.target.value })}
                        placeholder="https://www.linkedin.com/in/jane-doe/"
                        className="flex-1 min-w-0 bg-transparent text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none"
                      />
                      {nm && <span className="text-xs text-slate-400 shrink-0 hidden sm:inline">{nm}</span>}
                    </div>
                    <select
                      value={p.role}
                      onChange={e => setPerson(i, { role: e.target.value })}
                      className="rounded-lg bg-surface-800 border border-slate-700/60 text-xs text-slate-300 px-2 py-2 focus:outline-none"
                    >
                      {ROLES.map(r => <option key={r} value={r}>{t(r)}</option>)}
                    </select>
                    <button onClick={() => removePerson(i)} title={t('Remove')} className="text-slate-500 hover:text-rose-400 shrink-0 p-1">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )
              })}
            </div>

            <div className="mt-3 flex items-center gap-4 flex-wrap">
              <button onClick={addPerson} className="text-xs text-indigo-300 hover:text-indigo-200 inline-flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5" /> {t('Add interviewer')}
              </button>
              <button onClick={addClient} className="text-xs text-emerald-300 hover:text-emerald-200 inline-flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5" /> {t('Add end client')}
              </button>
            </div>

            {/* End client / deployment (staffing or consulting placement) */}
            {clients.length > 0 && (
              <div className="mt-5">
                <p className="text-sm text-slate-300 mb-1">{t('Where would you be deployed? (optional)')}</p>
                <p className="text-xs text-slate-500 mb-3">{t('Placed or contracted by a firm to work at a client? Add the client’s website so the package covers that company, its industry, and how to work in that space.')}</p>
                <div className="space-y-2.5">
                  {clients.map((c, i) => {
                    const nm = nameFromDomain(c.url)
                    return (
                      <div key={i} className="flex items-center gap-2">
                        <div className="flex-1 min-w-0 flex items-center gap-2 rounded-lg bg-surface-800 border border-slate-700/60 px-3 py-2">
                          <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          <input
                            value={c.url}
                            onChange={e => setClient(i, e.target.value)}
                            placeholder="https://www.endclient.com"
                            className="flex-1 min-w-0 bg-transparent text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none"
                          />
                          {nm && <span className="text-xs text-slate-400 shrink-0 hidden sm:inline">{nm}</span>}
                        </div>
                        <button onClick={() => removeClient(i)} title={t('Remove')} className="text-slate-500 hover:text-rose-400 shrink-0 p-1">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            <label className="block text-xs text-slate-400 mt-5 mb-1.5">{t('Notes (optional)')}</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={3}
              placeholder={t('Anything you know — their background, mutual context, what the day looks like…')}
              className="w-full rounded-lg bg-surface-800 border border-slate-700/60 text-sm text-slate-200 placeholder:text-slate-600 px-3 py-2 focus:outline-none resize-none"
            />

            {error && <p className="text-xs text-rose-300/80 mt-3">{error}</p>}

            <button
              onClick={generate}
              disabled={loading || !canCall}
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold text-sm text-white bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 disabled:opacity-50 transition-all"
            >
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> {t('Assembling your package…')}</> : <><Sparkles className="w-4 h-4" /> {plan ? t('Regenerate package') : t('Generate prep package')}</>}
            </button>
            {!canCall && (
              <p className="text-xs text-slate-500 mt-3">
                {t('Add your API key in the sidebar to generate your package.')}{' '}
                <button onClick={onOpenSettings} className="text-indigo-400 hover:text-indigo-300 underline">{t('Open Settings')}</button>
              </p>
            )}
          </div>
        ) : loading && !plan ? (
          <div className="flex items-center gap-2 text-slate-400 text-sm py-10 justify-center">
            <Loader2 className="w-5 h-5 animate-spin" /> {t('Assembling your package…')}
          </div>
        ) : (
          <div className="max-w-2xl mx-auto">
            <Markdown text={plan} />
          </div>
        )}
      </div>
    </div>
  )
}
