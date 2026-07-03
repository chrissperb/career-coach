import { useState, useEffect, useMemo } from 'react'
import { X, Plus, Trash2, Copy, Check, Download, RefreshCw, Loader2, Sparkles, ChevronRight, Linkedin, Building2, Printer, Users, Pin } from 'lucide-react'
import { completeChat, prepPackageSystemPrompt } from '../lib/api.js'
import { IS_LOCAL, TRIAL_URL } from '../config.js'
import { useSettings } from '../settings.jsx'
import { useLang } from '../i18n.jsx'
import { nameFromLinkedIn, nameFromDomain } from '../lib/contacts.js'
import { overallScore } from '../lib/score.js'
import { pinnedCueCards, themeFor, cueEyebrow } from '../lib/cueCards.js'
import { pinnedHotSeat, hsAccent } from '../lib/hotSeat.js'
import ScoreGauge from './ScoreGauge.jsx'

// Normalize a pasted URL into an openable href (adds https:// when missing).
const externalHref = url => {
  const u = (url || '').trim()
  if (!u) return null
  return /^https?:\/\//i.test(u) ? u : `https://${u}`
}

// The leading icon doubles as a link once a URL is entered: click to open it.
function FieldLink({ url, icon: Icon, color, title }) {
  const href = externalHref(url)
  if (!href) return <Icon className="w-4 h-4 shrink-0" style={{ color, opacity: 0.45 }} />
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" title={title}
      className="shrink-0 transition-opacity hover:opacity-70" style={{ color }}>
      <Icon className="w-4 h-4" />
    </a>
  )
}

// Saved packages used to embed a "# Interview Dossier …" H1 + a bold context line.
// That now lives in the styled paper header, so strip it from the body for both
// old (pre-generated) and new packages.
function stripLeadingDossierTitle(md) {
  const lines = (md || '').replace(/\r/g, '').split('\n')
  let i = 0
  while (i < lines.length && lines[i].trim() === '') i++
  if (!(i < lines.length && /^#\s+.*interview dossier/i.test(lines[i]))) return md
  i++
  while (i < lines.length && lines[i].trim() === '') i++
  if (i < lines.length && /^\*\*.*\*\*\s*$/.test(lines[i].trim())) i++   // drop the bold Candidate | Role | Job# line
  return lines.slice(i).join('\n').trimStart()
}

const ROLES = ['Recruiter', 'Hiring Manager', 'Team Lead', 'Panel Interviewer', 'Skip-level / Bar Raiser', 'Other']
const pkgKey = id => `prep_pkg_${id}`
const peopleKey = id => `prep_people_${id}`

function loadPeople(id) {
  try {
    const v = JSON.parse(localStorage.getItem(peopleKey(id)) || 'null')
    if (Array.isArray(v) && v.length) return v
  } catch {}
  return [{ url: '', role: 'Recruiter' }, { url: '', role: 'Hiring Manager' }]
}

// ── Markdown → document on "paper": headings, bold/italic/code, ordered &
// unordered lists, tables, blockquotes, and rules — so the package reads like a
// real briefing you just pulled from a folder. ──
const INK = '#33291a', INK_HEAD = '#4a3413', MUTED = '#7a6b50', RULE = '#d9c9a3', TH_BG = '#efe4c8'
const LINK_STYLE = { color: '#1d4ed8', textDecoration: 'underline', textDecorationColor: '#9bb4e6', textUnderlineOffset: '2px', fontWeight: 'inherit' }
const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Turn any mention of a known contact's name into a link to their LinkedIn /
// website, so panelists, referrals, and end clients are clickable right in the
// dossier. `links` is [{name, href}]. Pushes nodes onto `nodes` with running keys.
function renderText(text, links, nodes, kref) {
  if (!links?.length) { nodes.push(<span key={kref.k++}>{text}</span>); return }
  const sorted = [...links].sort((a, b) => b.name.length - a.name.length)
  const re = new RegExp(`(${sorted.map(l => escapeRe(l.name)).join('|')})`, 'g')
  for (const part of text.split(re)) {
    if (!part) continue
    const link = sorted.find(l => l.name === part)
    nodes.push(link
      ? <a key={kref.k++} href={link.href} target="_blank" rel="noopener noreferrer" style={LINK_STYLE}>{part}</a>
      : <span key={kref.k++}>{part}</span>)
  }
}
// Faint fractal-noise grain so the sheet reads like real paper.
const PAPER_NOISE = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.07'/%3E%3C/svg%3E\")"
// A patchy alpha mask so the stamp's ink looks eroded/distressed like real rubber.
const STAMP_DISTRESS = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='48'%3E%3Cfilter id='d'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.5' numOctaves='2' stitchTiles='stitch' result='t'/%3E%3CfeComponentTransfer in='t'%3E%3CfeFuncA type='discrete' tableValues='1 1 0 1 1 1 0 1 1 1'/%3E%3C/feComponentTransfer%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23d)'/%3E%3C/svg%3E\")"

function mdInline(text, links = []) {
  const nodes = []
  const kref = { k: 0 }
  let rest = text
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/
  while (rest.length) {
    const mt = rest.match(re)
    if (!mt) { renderText(rest, links, nodes, kref); break }
    if (mt.index > 0) renderText(rest.slice(0, mt.index), links, nodes, kref)
    const tok = mt[0]
    if (tok.startsWith('**')) nodes.push(<strong key={kref.k++}>{mdInline(tok.slice(2, -2), links)}</strong>)
    else if (tok.startsWith('`')) nodes.push(<code key={kref.k++} className="px-1 py-0.5 rounded text-[0.85em]" style={{ background: TH_BG }}>{tok.slice(1, -1)}</code>)
    else nodes.push(<em key={kref.k++}>{mdInline(tok.slice(1, -1), links)}</em>)
    rest = rest.slice(mt.index + tok.length)
  }
  return nodes
}
const splitRow = l => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim())
const isRow = l => /^\s*\|.*\|\s*$/.test(l)
const isSep = l => /^[\s|:-]+$/.test(l) && l.includes('-') && l.includes('|')

function MarkdownDoc({ text, links = [] }) {
  const lines = (text || '').replace(/\r/g, '').split('\n')
  const out = []
  let i = 0, key = 0
  while (i < lines.length) {
    const line = lines[i]
    if (isRow(line) && i + 1 < lines.length && isSep(lines[i + 1])) {
      const header = splitRow(line)
      i += 2
      const rows = []
      while (i < lines.length && isRow(lines[i])) { rows.push(splitRow(lines[i])); i++ }
      out.push(
        <div key={key++} className="my-4 overflow-x-auto">
          <table className="w-full text-sm border-collapse" style={{ color: INK }}>
            <thead><tr>{header.map((c, j) => <th key={j} className="text-left font-bold px-3 py-1.5 border" style={{ borderColor: RULE, background: TH_BG }}>{mdInline(c, links)}</th>)}</tr></thead>
            <tbody>{rows.map((r, ri) => <tr key={ri}>{r.map((c, j) => <td key={j} className="px-3 py-1.5 border align-top" style={{ borderColor: RULE }}>{mdInline(c, links)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )
      continue
    }
    const h = line.match(/^(#{1,6})\s+(.*)/)
    if (h) {
      const lvl = h[1].length, txt = h[2]
      if (lvl <= 1) out.push(<h1 key={key++} className="text-2xl font-bold mt-1 mb-3" style={{ color: INK_HEAD }}>{mdInline(txt, links)}</h1>)
      else if (lvl === 2) out.push(<h2 key={key++} className="text-lg font-bold mt-6 mb-2 pb-1" style={{ color: INK_HEAD, borderBottom: `2px solid ${RULE}` }}>{mdInline(txt, links)}</h2>)
      else out.push(<h3 key={key++} className="text-sm font-bold uppercase tracking-wide mt-4 mb-1" style={{ color: '#9a6b1e' }}>{mdInline(txt, links)}</h3>)
      i++; continue
    }
    if (/^\s*([-*_])\1{2,}\s*$/.test(line)) { out.push(<hr key={key++} className="my-5" style={{ border: 0, borderTop: `1px solid ${RULE}` }} />); i++; continue }
    if (/^\s*>\s?/.test(line)) {
      const buf = []
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) { buf.push(lines[i].replace(/^\s*>\s?/, '')); i++ }
      out.push(<blockquote key={key++} className="my-3 pl-3 py-1 text-sm italic" style={{ borderLeft: '4px solid #d9a441', color: MUTED }}>{mdInline(buf.join(' '), links)}</blockquote>)
      continue
    }
    if (/^\s*([-*+]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\.\s+/.test(line)
      const items = []
      while (i < lines.length && /^\s*([-*+]|\d+\.)\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*([-*+]|\d+\.)\s+/, '')); i++ }
      const inner = items.map((it, j) => <li key={j} className="my-1 leading-relaxed">{mdInline(it, links)}</li>)
      out.push(ordered
        ? <ol key={key++} className="list-decimal pl-6 my-2 space-y-0.5" style={{ color: INK }}>{inner}</ol>
        : <ul key={key++} className="list-disc pl-6 my-2 space-y-0.5" style={{ color: INK }}>{inner}</ul>)
      continue
    }
    if (line.trim() === '') { i++; continue }
    const para = [line]; i++
    while (i < lines.length && lines[i].trim() !== '' && !/^(#{1,6}\s|\s*([-*+]|\d+\.)\s|\s*>|\s*\|)/.test(lines[i]) && !/^\s*([-*_])\1{2,}\s*$/.test(lines[i])) { para.push(lines[i]); i++ }
    out.push(<p key={key++} className="text-sm leading-relaxed my-2" style={{ color: INK }}>{mdInline(para.join(' '), links)}</p>)
  }
  return <div>{out}</div>
}

// Pinned cue cards as post-its at the foot of the dossier — same band colors as the
// Job Match (green strength / blue growth / amber gap) so the candidate walks in with
// a ready "questions to ask" deck that matches the rest of the prep.
function PinnedCueCards({ cards, t }) {
  if (!cards.length) return null
  return (
    <div className="mt-9 pt-6" style={{ borderTop: '3px double #cdb277' }}>
      <div className="flex items-center gap-2 mb-1">
        <Pin className="w-4 h-4" style={{ color: '#9a6b1e' }} />
        <h2 className="text-lg font-bold" style={{ color: INK_HEAD }}>{t('Pinned Question Cue Cards')}</h2>
      </div>
      <p className="text-sm mb-4" style={{ color: MUTED }}>
        {t('The questions you flagged to ask — color-coded to your match: strengths, growth areas, and gaps.')}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map((q, i) => {
          const theme = themeFor(q)
          return (
            <div key={i} style={{ background: theme.bg, borderRadius: 5, boxShadow: '1px 3px 9px rgba(0,0,0,0.16)', breakInside: 'avoid', overflow: 'hidden' }}>
              <div style={{ height: 6, background: theme.strip, opacity: 0.9 }} />
              <div className="px-4 pt-3 pb-4">
                <span className="inline-block text-[10px] font-bold uppercase mb-1.5" style={{ color: theme.inkMed, letterSpacing: '0.1em', opacity: 0.7 }}>
                  {cueEyebrow(q, t)}
                </span>
                <p style={{ color: theme.inkMed, fontFamily: 'Caveat, cursive', fontSize: 20, fontWeight: 600, lineHeight: 1.2 }}>{q.question}</p>
                {q.why && <p className="mt-1.5" style={{ color: theme.inkLight, fontSize: 11.5, lineHeight: 1.45, opacity: 0.85 }}>{q.why}</p>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// Pinned "Are you ready for this?" questions — the ones the candidate flagged to
// rehearse answering. Rendered as crisp typed cards (their voice) so they read
// distinct from the handwritten cue cards above.
function RehearseCards({ cards, t }) {
  if (!cards.length) return null
  return (
    <div className="mt-9 pt-6" style={{ borderTop: '3px double #cdb277' }}>
      <div className="flex items-center gap-2 mb-1">
        <Pin className="w-4 h-4" style={{ color: '#9a6b1e' }} />
        <h2 className="text-lg font-bold" style={{ color: INK_HEAD }}>{t('Questions to rehearse')}</h2>
      </div>
      <p className="text-sm mb-4" style={{ color: MUTED }}>
        {t('The questions you flagged to answer — with the angle to take when they come up.')}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map((q, i) => {
          const accent = hsAccent(q)
          return (
            <div key={i} style={{ background: '#fffefb', border: '1px solid #e7ddc7', borderRadius: 6, boxShadow: '1px 3px 9px rgba(0,0,0,0.10)', breakInside: 'avoid', overflow: 'hidden' }}>
              <div style={{ height: 5, background: accent }} />
              <div className="px-4 pt-3 pb-4">
                <span className="inline-block text-[10px] font-bold uppercase mb-1.5" style={{ color: accent, letterSpacing: '0.1em' }}>
                  {t(q.type || 'About you')}
                </span>
                <p style={{ color: INK_HEAD, fontFamily: "'Iowan Old Style', Georgia, serif", fontSize: 15, fontWeight: 500, lineHeight: 1.35 }}>“{q.question}”</p>
                {q.angle && <p className="mt-2" style={{ color: MUTED, fontSize: 12, lineHeight: 1.5 }}><span style={{ fontFamily: 'Caveat, cursive', fontSize: 15, fontWeight: 700, color: accent }}>{t('Your angle')}: </span>{q.angle}</p>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Landing card: a manila folder that "opens" on hover (the document inside
// slides up) and reveals the package on click. ──
// A manila clasp envelope (landscape, metal-clasp center) — a physical mailer,
// not an email glyph. Matches the Prep Package "special delivery" motif.
function ManilaEnvelope({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="3" y="4.5" width="18" height="15" rx="1.6" />
      <path d="M3 9h18" />
      <circle cx="12" cy="14.25" r="1.9" />
      <path d="M12 12.35v-1.1M12 16.15v1.1M10.1 14.25H9M15 14.25h-1.1" />
    </svg>
  )
}

export function PrepPackageCard({ onOpen }) {
  const { t } = useLang()
  return (
    <button onClick={onOpen} data-tour="prep-package" className="group relative w-full max-w-2xl text-left" style={{ perspective: '1000px' }}>
      {/* the document inside — peeks out, and slides further up on hover */}
      <div
        className="absolute inset-x-6 -top-1 h-24 rounded-t-md transition-transform duration-300 ease-out group-hover:-translate-y-6"
        style={{ background: '#fdfaf0', border: '1px solid #e7dcc0', boxShadow: '0 -3px 10px rgba(0,0,0,0.12)' }}
      >
        <div className="px-4 pt-3 space-y-1.5 opacity-70">
          <div className="h-1.5 rounded" style={{ width: '58%', background: '#cbb98c' }} />
          <div className="h-1.5 rounded" style={{ width: '86%', background: '#e0d2ac' }} />
          <div className="h-1.5 rounded" style={{ width: '47%', background: '#e0d2ac' }} />
        </div>
      </div>

      {/* folder front cover */}
      <div
        className="relative rounded-lg p-5 sm:p-6 transition-transform duration-300 ease-out group-hover:-translate-y-0.5"
        style={{ background: 'linear-gradient(160deg,#ecdcb0,#e0c98c)', border: '1px solid #cdb277', boxShadow: '0 12px 30px rgba(0,0,0,0.38)' }}
      >
        {/* folder tab */}
        <div className="absolute -top-2.5 left-7 h-3 w-28 rounded-t-md" style={{ background: '#e6cf97', borderTop: '1px solid #cdb277', borderLeft: '1px solid #cdb277', borderRight: '1px solid #cdb277' }} />

        <div className="flex items-center gap-5">
          <div className="w-14 h-14 rounded-xl flex items-center justify-center shrink-0" style={{ background: '#5b4423', color: '#ecdcb0' }}>
            <ManilaEnvelope className="w-7 h-7" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="block" style={{ fontFamily: 'Caveat, cursive', fontSize: '28px', fontWeight: 700, color: '#5b4423', lineHeight: 1.05 }}>
              {t('Prep Package')}
            </span>
            <span className="block text-sm mt-1" style={{ color: '#7a6033' }}>
              {t('Add who you’re meeting and get a tailored game plan.')}
            </span>
          </div>
          <ChevronRight className="w-5 h-5 shrink-0 transition-transform duration-300 group-hover:translate-x-1" style={{ color: '#8a6a3a' }} />
        </div>

        {/* "SPECIAL DELIVERY" rubber stamp, top-right — eroded ink via mask + multiply */}
        <span
          className="pointer-events-none absolute right-2.5 top-2.5 px-2 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] leading-[1.05] text-center select-none"
          style={{
            transform: 'rotate(-8deg)',
            color: 'rgba(178,38,30,0.92)',
            border: '2px solid rgba(178,38,30,0.82)',
            borderRadius: 3,
            maxWidth: 86,
            mixBlendMode: 'multiply',
            WebkitMaskImage: STAMP_DISTRESS, maskImage: STAMP_DISTRESS,
            WebkitMaskSize: 'cover', maskSize: 'cover',
          }}
        >
          {t('Special Delivery')}
        </span>
      </div>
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
  // Use the SAME computed score as the Analysis-tab gauge (from the 1-5 dots,
  // honoring user adjustments) so the two screens always agree. Fall back to the
  // model's stored score only when there are no scored items.
  const pct = overallScore(analysis) ?? (typeof m.overallScore === 'number' ? m.overallScore : null)

  // Cue cards the candidate pinned in Interview Prep, read on open so the dossier
  // reflects their latest picks.
  const pinnedCards = useMemo(() => pinnedCueCards(analysis.id), [analysis.id])
  const rehearseCards = useMemo(() => pinnedHotSeat(analysis.id), [analysis.id])

  const savedPlan = analysis.prepPackage || (() => { try { return localStorage.getItem(pkgKey(analysis.id)) || '' } catch { return '' } })()
  const [people, setPeople] = useState(() => analysis.prepPeople?.length ? analysis.prepPeople : loadPeople(analysis.id))
  const [clients, setClients] = useState(() => analysis.prepClients || [])
  const [referrals, setReferrals] = useState(() => analysis.prepReferrals || [])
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

  function setReferral(i, url) { setReferrals(prev => prev.map((r, idx) => idx === i ? { url } : r)) }
  function addReferral() { setReferrals(prev => [...prev, { url: '' }]) }
  function removeReferral(i) { setReferrals(prev => prev.filter((_, idx) => idx !== i)) }

  async function generate() {
    if (!canCall) { onOpenSettings?.(); return }
    const enriched = people
      .filter(p => p.url.trim() || p.name)
      .map(p => ({ url: p.url.trim(), role: p.role, name: nameFromLinkedIn(p.url) }))
    const enrichedClients = clients
      .filter(c => c.url.trim())
      .map(c => ({ url: c.url.trim(), name: nameFromDomain(c.url) }))
    const enrichedReferrals = referrals
      .filter(r => r.url.trim())
      .map(r => ({ url: r.url.trim(), name: nameFromLinkedIn(r.url) }))
    setLoading(true); setError(''); setPlan(''); setEditing(false)
    try {
      const systemPrompt = prepPackageSystemPrompt(analysis, enriched, enrichedClients, enrichedReferrals)
      // NON-STREAMING by design: streaming long docs through the trial Edge Function
      // trickles under its CPU throttle and is killed at the ~150s wall clock (verified),
      // so the package arrived truncated. A single complete() call (like the résumé
      // builder) returns whole. The prompt requires an explicit end-marker; if a pass
      // still ends without it (max_tokens), resume until the marker appears.
      const MARKER = /[—-]\s*End of Prep Package\s*[—-]/i
      const stripMarker = txt => txt.replace(/\*?[—-]\s*End of Prep Package\s*[—-]\*?/gi, '').trimEnd()
      let full = ''
      for (let pass = 0; pass < 5; pass++) {
        const msgs = pass === 0
          ? [{ role: 'user', content: 'Generate my interview prep package.' }]
          : [
              { role: 'user', content: 'Generate my interview prep package.' },
              { role: 'assistant', content: full },
              { role: 'user', content: 'Continue the package from exactly where you left off — do not repeat anything already written; if you stopped mid-sentence, resume mid-sentence. Remember to finish with the exact end-marker line.' },
            ]
        const part = await completeChat({ messages: msgs, systemPrompt, maxTokens: 4096 })
        full += part
        setPlan(stripMarker(full)) // render each completed pass as it lands
        if (MARKER.test(full) || part.trim().length < 40) break
      }
      const text = stripMarker(full)
      setPlan(text)
      const when = new Date().toISOString()
      setGeneratedAt(when)
      // Persist on the analysis so it's saved + synced and reused as-is until the
      // user edits the panel and regenerates.
      onSave?.({ ...analysis, prepPackage: text, prepPeople: people, prepClients: clients, prepReferrals: referrals, prepGeneratedAt: when })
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

  // Plan + the pinned cue cards as plain markdown, so Copy / .md match the on-screen
  // dossier (the PDF gets the styled post-its straight from the DOM).
  function fullMarkdown() {
    let md = plan
    if (pinnedCards.length) {
      md += `\n\n## ${t('Pinned Question Cue Cards')}\n\n`
      for (const q of pinnedCards) {
        md += `- **${cueEyebrow(q, t)}** — ${q.question}`
        if (q.why) md += `  \n  _${q.why}_`
        md += '\n'
      }
    }
    if (rehearseCards.length) {
      md += `\n\n## ${t('Questions to rehearse')}\n\n`
      for (const q of rehearseCards) {
        md += `- **${t(q.type || 'About you')}** — ${q.question}`
        if (q.angle) md += `  \n  _${t('Your angle')}: ${q.angle}_`
        md += '\n'
      }
    }
    return md
  }

  function copy() { navigator.clipboard.writeText(fullMarkdown()); setCopied(true); setTimeout(() => setCopied(false), 1600) }

  const docTitle = `Interview Prep - ${(m.jobTitle || 'role')}${m.company ? ' at ' + m.company : ''}`.replace(/[\\/:*?"<>|]/g, '')

  // Quality PDF that keeps the manila/"Special Delivery" dossier look. A dedicated
  // print window (portrait) flows the sheet across pages — the browser's Save as
  // PDF in the print dialog produces the file.
  function downloadPDF() {
    const node = document.getElementById('prep-paper')
    if (!node) return
    // Carry the app's stylesheets so Tailwind utilities + tokens render in the
    // new window (Vite injects <style> in dev; a built <link> in prod).
    const styleTags = Array.from(document.querySelectorAll('style')).map(s => s.outerHTML).join('\n')
    const linkTags = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map(l => `<link rel="stylesheet" href="${l.href}">`).join('\n')
    const w = window.open('', '_blank', 'width=900,height=1100')
    if (!w) return
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${docTitle}</title>
${linkTags}
${styleTags}
<style>
  @page { size: A4 portrait; margin: 14mm; }
  html, body { margin: 0; background: #faf6ea; }
  body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  /* Neutralize any copied @media print isolation, and make the dossier flow. */
  @media print { body *, .cc-pdf, .cc-pdf * { visibility: visible !important; } }
  .cc-pdf { background: #faf6ea; color: #33291a; max-width: 760px; margin: 0 auto; padding: 10mm 8mm; }
  .cc-pdf table { width: 100%; }
  .cc-pdf h1, .cc-pdf h2, .cc-pdf h3 { break-after: avoid-page; page-break-after: avoid; }
  .cc-pdf li, .cc-pdf tr, .cc-pdf blockquote, .cc-pdf img, .cc-pdf svg { break-inside: avoid; page-break-inside: avoid; }
</style>
</head><body><div class="cc-pdf">${node.innerHTML}</div></body></html>`)
    w.document.close()
    // Let the carried stylesheets load before printing.
    setTimeout(() => { try { w.focus(); w.print() } catch {} }, 600)
  }

  function download() {
    const blob = new Blob([fullMarkdown()], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${docTitle}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="fixed inset-0 z-50 backdrop-blur-sm flex flex-col" style={{ background: 'color-mix(in srgb, var(--bg-page) 95%, transparent)' }}>
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-slate-700/50 shrink-0">
        <div className="flex items-center gap-2">
          <ManilaEnvelope className="w-5 h-5 text-amber-300" />
          <h2 className="text-slate-100" style={{ fontFamily: 'Caveat, cursive', fontSize: '26px', fontWeight: 700 }}>{t('Prep Package')}</h2>
          <span className="text-xs text-slate-500 hidden sm:inline">· {m.jobTitle} {m.company ? `@ ${m.company}` : ''}</span>
          {plan && !editing && generatedAt && <span className="text-[11px] text-slate-500 hidden md:inline">· {t('saved')} {fmtWhen(generatedAt)}</span>}
        </div>
        <div className="flex items-center gap-2">
          {plan && !editing && !loading && (
            <>
              <button onClick={copy} className="h-9 px-3 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-semibold flex items-center gap-1.5">
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied ? t('Copied') : t('Copy')}
              </button>
              <button onClick={downloadPDF} className="h-9 px-3 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-semibold flex items-center gap-1.5">
                <Printer className="w-4 h-4" /> {t('Download PDF')}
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
                      <FieldLink url={p.url} icon={Linkedin} color="#38bdf8" title={t('Open LinkedIn')} />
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
              <button onClick={addReferral} className="text-xs text-violet-300 hover:text-violet-200 inline-flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5" /> {t('Add referral')}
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
                          <FieldLink url={c.url} icon={Building2} color="#34d399" title={t('Open website')} />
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

            {/* Network / referrals — who in your circle could open a door */}
            {referrals.length > 0 && (
              <div className="mt-5">
                <p className="text-sm text-slate-300 mb-1">{t('Who could open a door for you? (optional)')}</p>
                <p className="text-xs text-slate-500 mb-3">{t('Add the LinkedIn page of anyone in your network connected to this role or company. We’ll remind you who to ask for a warm intro, inside intel, or a referral.')}</p>
                <div className="space-y-2.5">
                  {referrals.map((r, i) => {
                    const nm = nameFromLinkedIn(r.url)
                    return (
                      <div key={i} className="flex items-center gap-2">
                        <div className="flex-1 min-w-0 flex items-center gap-2 rounded-lg bg-surface-800 border border-slate-700/60 px-3 py-2">
                          <FieldLink url={r.url} icon={Linkedin} color="#a78bfa" title={t('Open LinkedIn')} />
                          <input
                            value={r.url}
                            onChange={e => setReferral(i, e.target.value)}
                            placeholder="https://www.linkedin.com/in/your-contact/"
                            className="flex-1 min-w-0 bg-transparent text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none"
                          />
                          {nm && <span className="text-xs text-slate-400 shrink-0 hidden sm:inline">{nm}</span>}
                        </div>
                        <button onClick={() => removeReferral(i)} title={t('Remove')} className="text-slate-500 hover:text-rose-400 shrink-0 p-1">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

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
          <div className="flex flex-col items-center gap-3 text-slate-400 text-sm py-10">
            <span className="flex items-center gap-2"><Loader2 className="w-5 h-5 animate-spin" /> {t('Assembling your package…')}</span>
            <span className="text-xs text-slate-500">{t('A compact, printable dossier — role, company, and your panel. Usually under a minute.')}</span>
          </div>
        ) : (
          // The package as a sheet of paper sitting in an open manila folder.
          <div className="max-w-3xl mx-auto relative pt-3 pb-4">
            <div className="prep-no-print absolute -inset-x-2 -top-1 bottom-3 rounded-lg" style={{ background: 'linear-gradient(160deg,#e6d199,#dcc184)' }} />
            <div className="prep-no-print absolute -top-2 left-8 h-4 w-36 rounded-t-md" style={{ background: '#e6d199' }} />
            <div id="prep-paper" className="relative rounded-md p-7 sm:p-10" style={{ background: '#faf6ea', backgroundImage: `${PAPER_NOISE}, linear-gradient(180deg, rgba(255,255,255,0.45), rgba(255,250,235,0) 24%)`, boxShadow: '0 12px 34px rgba(0,0,0,0.4), inset 0 0 80px rgba(120,90,40,0.08)' }}>
              {/* Brand row — logo left, dossier stamp + date stacked top-right */}
              <div className="flex items-start justify-between gap-3 mb-5">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-md flex items-center justify-center" style={{ background: '#fbbf24', color: '#2c1f14', fontFamily: 'Caveat, cursive', fontWeight: 700, fontSize: 18 }}>CC</div>
                  <div className="leading-tight">
                    <div style={{ fontFamily: 'Caveat, cursive', fontWeight: 700, fontSize: 22, color: '#5b4423' }}>Career Coach</div>
                    <div className="text-[10px] uppercase tracking-wider" style={{ color: '#9a7b48' }}>{t('Prep Package')}</div>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <span
                    className="select-none text-center"
                    style={{
                      transform: 'rotate(-2.5deg)',
                      color: 'rgba(178,38,30,0.92)',
                      border: '3px solid rgba(178,38,30,0.82)',
                      borderRadius: 5,
                      padding: '5px 14px',
                      fontWeight: 800,
                      fontSize: 18,
                      textTransform: 'uppercase',
                      letterSpacing: '0.14em',
                      lineHeight: 1.05,
                      mixBlendMode: 'multiply',
                      WebkitMaskImage: STAMP_DISTRESS, maskImage: STAMP_DISTRESS,
                      WebkitMaskSize: 'cover', maskSize: 'cover',
                    }}
                  >
                    {t('Interview Dossier')}
                  </span>
                  {generatedAt && <div className="text-[10px] leading-tight" style={{ color: '#9a7b48' }}>{fmtWhen(generatedAt)}</div>}
                </div>
              </div>

              {/* Match-score summary — the gauge is floated so the candidate
                  summary text wraps around its ring and reads as one block. */}
              <div className="mb-6 pb-4" style={{ borderBottom: '3px double #cdb277' }}>
                {pct != null && (
                  <div className="float-right ml-5 mb-1" style={{ shapeOutside: 'circle(52%)', WebkitShapeOutside: 'circle(52%)' }}>
                    <ScoreGauge score={pct} size={108} track="#e7d8b0" textColor="#5b4423" subColor="#9a7b48" />
                  </div>
                )}
                {m.candidateName && <div style={{ fontFamily: 'Caveat, cursive', fontWeight: 700, fontSize: 24, color: '#5b4423', lineHeight: 1.1 }}>{m.candidateName}</div>}
                <div className="text-sm" style={{ color: '#7a6b50' }}>
                  {[m.jobTitle, m.company, m.jobNumber && `Job ${m.jobNumber}`].filter(Boolean).join(' · ')}
                </div>
                {m.executiveSummary && <p className="text-sm leading-relaxed mt-2" style={{ color: INK }}>{m.executiveSummary}</p>}
                <div style={{ clear: 'both' }} />
              </div>

              <MarkdownDoc
                text={stripLeadingDossierTitle(plan)}
                links={[
                  ...people.map(p => ({ name: nameFromLinkedIn(p.url), href: externalHref(p.url) })),
                  ...referrals.map(r => ({ name: nameFromLinkedIn(r.url), href: externalHref(r.url) })),
                  ...clients.map(c => ({ name: nameFromDomain(c.url), href: externalHref(c.url) })),
                ].filter(l => l.name && l.href)}
              />
              {loading && (
                <p className="flex items-center gap-2 mt-4 text-xs" style={{ color: '#9a7b48' }}>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> {t('Continuing the package…')}
                </p>
              )}
              {!loading && <PinnedCueCards cards={pinnedCards} t={t} />}
              {!loading && <RehearseCards cards={rehearseCards} t={t} />}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
