import { useState, useEffect } from 'react'
import { X, FileText, Send, Plus, Trash2, Linkedin, Sparkles } from 'lucide-react'
import { useLang } from '../i18n.jsx'

// The Dossier — the recruiter's per-opening editor (a recruiter-side sibling of
// the candidate Prep Package). Captures hiring manager, interview panel, end
// client, the Role Model, and the recruiter's private "intangibles" (the read
// beyond the JD). Panel / end client / Role Model flow into the candidate's
// Prep Package when sent; Intangibles stay private to the firm.

const FIELD = { width: '100%', borderRadius: 'var(--radius-md)', background: 'var(--surface-input)', border: '1px solid var(--border-input)', padding: '10px 12px', fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-primary)', outline: 'none', boxSizing: 'border-box' }

export default function RecruiterDossier({ role, onClose, onSend }) {
  const { t } = useLang()
  const d = role.dossier
  const [panel, setPanel] = useState(d.panel.length ? d.panel : [{ name: '', role: 'Hiring Manager' }])
  const [hm, setHm] = useState(d.hiringManager)
  const [endClient, setEndClient] = useState(d.endClient)
  const [rmUrl, setRmUrl] = useState(d.roleModelUrl)
  const [rmNote, setRmNote] = useState(d.roleModelNote)
  const [intangibles, setIntangibles] = useState(d.intangibles)
  const roles = ['Recruiter (internal)', 'Hiring Manager', 'Team Lead', 'Panel Interviewer', 'Skip-level / Bar Raiser', 'End-client stakeholder']

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // Demo seed is static — "save" edits the in-memory dossier so the session
  // reflects it (real persistence arrives with per-firm data).
  function save() {
    Object.assign(d, { hiringManager: hm, endClient, panel: panel.filter(p => p.name.trim()), roleModelUrl: rmUrl, roleModelNote: rmNote, intangibles })
  }

  const Label = ({ children, hint }) => (
    <div className="flex items-baseline" style={{ gap: 8, margin: '18px 0 8px' }}>
      <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)' }}>{children}</span>
      {hint && <span style={{ fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--text-muted)' }}>{hint}</span>}
    </div>
  )

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center" style={{ background: 'rgba(10,7,4,0.78)', backdropFilter: 'blur(4px)', padding: 24 }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ width: 'min(640px, 100%)', maxHeight: '90vh', overflowY: 'auto', background: 'var(--surface-card)', border: '1px solid var(--border-card)', borderRadius: 'var(--radius-xl)', boxShadow: 'var(--shadow-raised)' }}>
        {/* Header */}
        <div className="sticky top-0 z-[2] flex items-center justify-between" style={{ gap: 12, padding: '20px 24px', borderBottom: '1px solid var(--border-card)', background: 'var(--surface-card)' }}>
          <div className="flex items-center min-w-0" style={{ gap: 11 }}>
            <span className="flex items-center justify-center shrink-0" style={{ width: 40, height: 40, borderRadius: 10, background: role.clientBg, color: '#fff', fontFamily: 'var(--font-body)', fontSize: 15, fontWeight: 700 }}>{role.clientLogo}</span>
            <div className="min-w-0">
              <div className="flex items-center" style={{ gap: 8 }}>
                <FileText style={{ width: 16, height: 16, color: 'var(--accent)' }} />
                <h2 className="whitespace-nowrap" style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>{t('The Dossier')}</h2>
              </div>
              <div className="truncate" style={{ fontFamily: 'var(--font-body)', fontSize: 12.5, color: 'var(--text-secondary)' }}>{role.jobTitle} · {role.client}</div>
            </div>
          </div>
          <button onClick={onClose} aria-label={t('Close')} className="flex items-center justify-center shrink-0 hover:opacity-80" style={{ width: 34, height: 34, borderRadius: '50%', border: '1px solid var(--border-card)', background: 'var(--surface-input)', color: 'var(--text-secondary)' }}><X style={{ width: 17, height: 17 }} /></button>
        </div>

        <div style={{ padding: '4px 24px 24px' }}>
          <Label>{t('Hiring manager')}</Label>
          <input value={hm} onChange={e => setHm(e.target.value)} placeholder={t('Name — title')} style={FIELD} />
          <Label>{t('End client')}</Label>
          <input value={endClient} onChange={e => setEndClient(e.target.value)} placeholder={t('Who the placement is really for')} style={FIELD} />

          {/* Interview panel */}
          <Label hint={t('who the candidate will face')}>{t('Interview panel')}</Label>
          <div className="flex flex-col" style={{ gap: 8 }}>
            {panel.map((p, i) => (
              <div key={i} className="flex" style={{ gap: 8 }}>
                <input value={p.name} onChange={e => setPanel(panel.map((x, idx) => idx === i ? { ...x, name: e.target.value } : x))} placeholder={t('Name or LinkedIn URL')} style={{ ...FIELD, flex: 1 }} />
                <select value={p.role} onChange={e => setPanel(panel.map((x, idx) => idx === i ? { ...x, role: e.target.value } : x))} className="shrink-0" style={{ ...FIELD, width: 'auto' }}>
                  {roles.map(r => <option key={r} value={r}>{t(r)}</option>)}
                </select>
                <button onClick={() => setPanel(panel.filter((_, idx) => idx !== i))} aria-label={t('Remove interviewer')} className="shrink-0 hover:opacity-80" style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', padding: 6 }}><Trash2 style={{ width: 16, height: 16 }} /></button>
              </div>
            ))}
          </div>
          <button onClick={() => setPanel([...panel, { name: '', role: 'Panel Interviewer' }])} className="inline-flex items-center hover:opacity-80" style={{ gap: 6, marginTop: 8, border: 'none', background: 'transparent', fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: 'var(--accent-hover)' }}><Plus style={{ width: 14, height: 14 }} /> {t('Add interviewer')}</button>

          {/* Role Model */}
          <Label hint={t('who’s in the seat today')}>{t('Role Model')}</Label>
          <div className="flex items-center" style={{ gap: 8, marginBottom: 8 }}>
            <span className="flex items-center" style={{ paddingLeft: 12, color: '#0a66c2' }}><Linkedin style={{ width: 16, height: 16 }} /></span>
            <input value={rmUrl} onChange={e => setRmUrl(e.target.value)} placeholder={t('LinkedIn of who holds this role today')} style={{ ...FIELD, marginLeft: -8 }} />
          </div>
          <textarea value={rmNote} onChange={e => setRmNote(e.target.value)} rows={2} placeholder={t('What great looks like — who the candidate should study and why.')} style={{ ...FIELD, resize: 'vertical', fontFamily: 'var(--font-display)', fontSize: 16, lineHeight: 1.5 }} />

          {/* Intangibles — the precise-pitch read, private to the firm */}
          <Label hint={t('reads beyond the JD — private to your firm')}>{t('Intangibles')}</Label>
          <textarea value={intangibles} onChange={e => setIntangibles(e.target.value)} rows={4} placeholder={t('What the JD won’t tell the candidate. The real bar, the politics, the pitch angle that lands.')} style={{ ...FIELD, resize: 'vertical', fontFamily: 'var(--font-display)', fontSize: 17, lineHeight: 1.55, background: 'var(--surface-tint)', borderColor: 'var(--border-tint)', color: 'var(--text-tint)' }} />
          <p style={{ margin: '8px 0 0', fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>
            <Sparkles style={{ width: 12, height: 12, display: 'inline', verticalAlign: '-1px' }} /> {t('The panel, end client and Role Model flow into the candidate’s Prep Package. Intangibles stay private to your firm and sharpen the match.')}
          </p>

          {/* Footer */}
          <div className="flex" style={{ gap: 10, marginTop: 22 }}>
            <button onClick={() => { save(); onClose() }} className="flex-1 font-semibold transition-all hover:opacity-90" style={{ padding: '11px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-card)', background: 'var(--surface-input)', color: 'var(--text-primary)', fontSize: 14 }}>{t('Save dossier')}</button>
            <button onClick={() => { save(); onSend() }} className="flex-1 inline-flex items-center justify-center gap-2 font-semibold transition-all hover:opacity-90" style={{ padding: '11px', borderRadius: 'var(--radius-md)', border: 'none', background: 'var(--accent)', color: 'var(--accent-contrast)', fontSize: 14 }}>
              <Send style={{ width: 15, height: 15 }} /> {t('Save & send prep')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
