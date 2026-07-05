import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import { useLang } from '../i18n.jsx'

// The Post — a personal note from the builder: the LinkedIn launch post,
// rendered as a faithful LinkedIn-style card. Opened from the Coach's Lamp.
const LI_FONT = '-apple-system, "Segoe UI", system-ui, sans-serif'

export default function ThePost({ onClose }) {
  const { t } = useLang()
  const [expanded, setExpanded] = useState(false)

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const P = ({ children }) => <p style={{ margin: '0 0 14px', fontFamily: LI_FONT, fontSize: 14, lineHeight: 1.5, color: '#1f1f1f', whiteSpace: 'pre-wrap' }}>{children}</p>
  const Blue = ({ children, href, bold }) => (
    <a href={href || '#'} target={href ? '_blank' : undefined} rel={href ? 'noopener noreferrer' : undefined} onClick={e => !href && e.preventDefault()} style={{ color: '#0a66c2', textDecoration: 'none', fontWeight: bold ? 700 : 600 }}>{children}</a>
  )

  const ActionBtn = ({ d, label }) => (
    <button
      className="flex-1 inline-flex items-center justify-center"
      style={{ gap: 7, padding: '11px 4px', border: 'none', borderRadius: 6, background: 'transparent', cursor: 'pointer', fontFamily: LI_FONT, fontSize: 13.5, fontWeight: 600, color: '#5f5f5f' }}
      onMouseEnter={e => { e.currentTarget.style.background = '#f0f0f0' }}
      onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
    >
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
      {label}
    </button>
  )

  return (
    <div className="fixed inset-0 z-[85] flex flex-col items-center overflow-y-auto" style={{ background: 'rgba(10,7,4,0.82)', backdropFilter: 'blur(4px)', padding: '30px 18px 40px' }} onClick={onClose}>
      <p className="text-center" style={{ margin: '0 0 12px', fontFamily: 'var(--font-display)', fontSize: 19, color: '#e6b870' }}>{t('from me, to you — the post that started it ✎')}</p>

      <div onClick={e => e.stopPropagation()} className="relative shrink-0" style={{ width: 'min(560px, 100%)', background: '#fff', borderRadius: 10, boxShadow: '0 18px 50px rgba(0,0,0,0.5)' }}>
        <button onClick={onClose} aria-label={t('Close')} className="absolute flex items-center justify-center" style={{ top: 12, right: 12, width: 30, height: 30, borderRadius: '50%', border: 'none', background: 'transparent', color: '#5f5f5f', cursor: 'pointer' }}>
          <X style={{ width: 17, height: 17 }} />
        </button>

        {/* Author */}
        <div className="flex" style={{ gap: 11, padding: '18px 20px 10px' }}>
          <span className="flex items-center justify-center shrink-0" style={{ width: 48, height: 48, borderRadius: '50%', background: '#0a66c2', color: '#fff', fontFamily: LI_FONT, fontSize: 17, fontWeight: 700 }}>FA</span>
          <div style={{ fontFamily: LI_FONT, lineHeight: 1.35, paddingRight: 30 }}>
            <div style={{ fontSize: 14.5, color: '#1f1f1f' }}><strong>Fernando Abreu</strong> <span style={{ color: '#5f5f5f', fontWeight: 400 }}>· {t('You')}</span></div>
            <div style={{ fontSize: 12.5, color: '#5f5f5f' }}>Technical Program Manager · Builder of CareerCoach</div>
            <div style={{ fontSize: 12, color: '#5f5f5f' }}>{t('Now')} · 🌐</div>
          </div>
        </div>

        {/* Body — collapsed after the hook, faithful "…see more". */}
        <div style={{ padding: '4px 20px 0' }}>
          <P>{t("Today I was supposed to pick up my 10-year crystal at Microsoft. I'd been looking forward to it for a long time. Instead, my role was cut in an AI-driven restructuring.")}{!expanded && <span> <button onClick={() => setExpanded(true)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0, fontFamily: 'inherit', fontSize: 14, color: '#5f5f5f', fontWeight: 600 }}>{t('…see more')}</button></span>}</P>
          {expanded && (
            <>
              <P>{t('So I did what you do: rewrote the resume, signed up for LinkedIn Premium, networked hard, applied for dozens of jobs, breathed through the "after careful consideration" canned emails and AI-screening calls, prepped for interviews, sat by the phone waiting for callbacks.')}</P>
              <P>{t('And somewhere in that grind, I started building the platform I wished I had from Day 1. One I could prep with on my own time, that cut through the overwhelm instead of adding to it. I leaned on it every day of my job search. It worked: after 100 days on the journey, I got the callback with the first job offer.')}</P>
              <P>{t("But I kept thinking about everyone still out there on the journey. So today, on what would have been my 10-year work anniversary, I'm handing that coach to all of you.")}</P>
              <P>{t('Meet CareerCoach, the AI for Good:')}</P>
              <P>{t('→ Choose your journey\n→ Score your resume\n→ Publish your website\n→ Get interview ready')}</P>
              <P>{t('All free. Pay it forward for the next person in line when you land your job.')}</P>
              <P>{t("It's live in Beta 👇")}{'\n'}<Blue href="https://fefoabreu.me/career-coach" bold>https://fefoabreu.me/career-coach</Blue></P>
              <P>{t('A special Obrigado to my good friend João Birk, who not only bootstrapped me into the world of Claude Code, but also awakened the SW engineer in me and refueled my calling to do good for others. And to my family – Anjelica, Alessia, and Flavia – who carried me through the tough rejection days. Everyone deserves a corner like that.')}</P>
              <P>{t('And to you, whether it\'s Day 1 or Week 15: we know how much those hollow "good lucks" hurt. So instead I say: I\'m rooting for you! 🧡')}</P>
              <P><Blue bold>#AIforGood</Blue> <Blue bold>#CareerCoach</Blue> <Blue bold>#JobSearch</Blue> <Blue bold>#PayItForward</Blue></P>
            </>
          )}

          {/* Link preview card */}
          <a href="https://fefoabreu.me/career-coach" target="_blank" rel="noopener noreferrer" className="block overflow-hidden" style={{ textDecoration: 'none', border: '1px solid #e0e0e0', borderRadius: 4, marginBottom: 10 }}>
            <div className="text-center" style={{ background: '#d4e2f0', padding: '44px 20px' }}>
              <span style={{ fontFamily: LI_FONT, fontSize: 30, fontWeight: 800, color: '#0a66c2', letterSpacing: '-0.5px' }}>CareerCoach</span>
              <span style={{ fontFamily: LI_FONT, fontSize: 17, color: '#5f6b76' }}> · AI for Good</span>
            </div>
            <div style={{ background: '#eef3f8', padding: '10px 14px' }}>
              <div style={{ fontFamily: LI_FONT, fontSize: 13.5, fontWeight: 700, color: '#1f1f1f', lineHeight: 1.35 }}>CareerCoach — choose your journey, score your resume, get interview ready</div>
              <div style={{ fontFamily: LI_FONT, fontSize: 12, color: '#5f5f5f', marginTop: 3 }}>fefoabreu.me</div>
            </div>
          </a>
        </div>

        {/* Social proof */}
        <div className="flex items-center justify-between" style={{ padding: '4px 20px 8px', fontFamily: LI_FONT, fontSize: 12, color: '#5f5f5f' }}>
          <span className="inline-flex items-center">
            <span className="inline-flex items-center justify-center" style={{ width: 16, height: 16, borderRadius: '50%', background: '#378fe9', border: '1.5px solid #fff', fontSize: 8, zIndex: 3 }}>👍</span>
            <span className="inline-flex items-center justify-center" style={{ width: 16, height: 16, borderRadius: '50%', background: '#df704d', border: '1.5px solid #fff', fontSize: 8, marginLeft: -5, zIndex: 2 }}>🧡</span>
            <span className="inline-flex items-center justify-center" style={{ width: 16, height: 16, borderRadius: '50%', background: '#6dae4f', border: '1.5px solid #fff', fontSize: 8, marginLeft: -5, zIndex: 1 }}>👏</span>
            <span style={{ marginLeft: 6 }}>{t('João Birk and 247 others')}</span>
          </span>
          <span>{t('38 comments · 12 reposts')}</span>
        </div>

        {/* Actions */}
        <div className="flex" style={{ borderTop: '1px solid #e8e8e8', padding: '2px 10px 6px', gap: 2 }}>
          <ActionBtn label={t('Like')} d="M7 10v12 M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
          <ActionBtn label={t('Comment')} d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          <ActionBtn label={t('Repost')} d="m17 2 4 4-4 4 M3 11v-1a4 4 0 0 1 4-4h14 M7 22l-4-4 4-4 M21 13v1a4 4 0 0 1-4 4H3" />
          <ActionBtn label={t('Send')} d="m22 2-7 20-4-9-9-4Z M22 2 11 13" />
        </div>
      </div>
    </div>
  )
}
