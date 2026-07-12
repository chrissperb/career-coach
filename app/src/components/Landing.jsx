import { useState } from 'react'
import { Compass, Briefcase, Users, Check, ArrowRight, Sparkles, Cloud, CloudOff } from 'lucide-react'
import LandingZoneLip from './LandingZoneLip.jsx'
import EngineLip from './EngineLip.jsx'
import { useLang } from '../i18n.jsx'
import { useAuth } from '../auth.jsx'
import useIsMobile from '../hooks/useIsMobile.js'

// "Choose your journey" — the entry point. Routes personas 1–2 into the
// Candidate app and persona 3 into the Recruiter workspace. Once chosen, the
// user stays there (candidates never see the recruiter option again).
// Faithful recreation of design_handoff_navigation_revamp/prototype/Landing.jsx
// using this repo's tokens + lucide-react.

const JOURNEYS = [
  {
    id: 'candidate', persona: 'comeback', Icon: Compass,
    strip: 'var(--postit-yellow-strip)', tint: 'var(--postit-yellow-ink)', noteBg: 'var(--postit-yellow-bg)',
    kicker: 'The Comeback', title: 'I was just laid off',
    body: 'Years of real experience, suddenly between roles. Revamp your résumé, stand up a personal site, and get your story straight — fast.',
    features: ['Fit-gap analysis on any job', 'Tailored, ATS-ready résumé', 'A portfolio site that positions you'],
    tier: 'free', cta: 'Start my comeback',
  },
  {
    id: 'candidate', persona: 'search', Icon: Briefcase,
    strip: 'var(--postit-blue-strip)', tint: 'var(--postit-blue-ink)', noteBg: 'var(--postit-blue-bg)',
    kicker: 'The Job Search', title: 'I’m actively applying',
    body: 'Score every role, close your gaps, and walk into each interview with a plan — cue cards, a live mock, and a Special-Delivery prep dossier.',
    features: ['Question cue cards & live mock', 'The “Special Delivery” Prep Package', 'Interview tracker rolodex'],
    tier: 'free', cta: 'Prep my next interview',
  },
  {
    id: 'recruiter', persona: 'recruiter', Icon: Users,
    strip: 'var(--postit-purple-strip)', tint: 'var(--postit-purple-ink)', noteBg: 'var(--postit-purple-bg)',
    kicker: 'The Recruiter', title: 'I place candidates',
    body: 'Capture every role across your clients, pool your candidates, and see exactly how each one stacks up — and how to prep them to win.',
    features: ['Roles across all your clients', 'Rank candidates vs. any JD', 'Generate interview kits at scale'],
    tier: 'pro', cta: 'Open Recruiter Mode',
  },
]

function JourneyCard({ j, i, onChoose }) {
  const { t } = useLang()
  const [hover, setHover] = useState(false)
  const tilt = (i - 1) * 0.7
  const Icon = j.Icon
  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className="relative flex-1 overflow-hidden"
      style={{
        minWidth: 280, maxWidth: 360,
        background: 'var(--surface-card)', border: '1px solid var(--border-card)', borderRadius: 'var(--radius-lg)',
        boxShadow: hover ? 'var(--shadow-raised)' : 'var(--shadow-card)',
        transform: hover ? 'translateY(-6px) rotate(0deg)' : `translateY(0) rotate(${tilt}deg)`,
        transition: 'transform var(--dur-base) var(--ease-out), box-shadow var(--dur-base) ease',
      }}
    >
      <div style={{ height: 7, background: j.strip, opacity: 0.9 }} />
      <div style={{ padding: '26px 26px 28px' }}>
        <div className="flex items-center justify-between" style={{ marginBottom: 16 }}>
          <span
            className="flex items-center justify-center shrink-0"
            style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', background: j.noteBg, color: j.tint }}
          >
            <Icon style={{ width: 24, height: 24 }} />
          </span>
          {j.tier === 'pro' ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold"
              style={{ background: '#fbbf24', color: '#2c1f14' }}>
              <Sparkles className="w-3 h-3" style={{ fill: 'currentColor' }} /> {t('Enterprise')}
            </span>
          ) : (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold"
              style={{ background: 'color-mix(in srgb, var(--data-green) 14%, transparent)', color: 'var(--data-green)', border: '1px solid color-mix(in srgb, var(--data-green) 35%, transparent)' }}>
              {t('Free · pay it forward')}
            </span>
          )}
        </div>
        <p style={{ margin: '0 0 2px', fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--accent-hover)' }}>{t(j.kicker)}</p>
        <h3 style={{ margin: '0 0 10px', fontFamily: 'var(--font-body)', fontSize: 23, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.15 }}>{t(j.title)}</h3>
        <p style={{ margin: '0 0 18px', fontFamily: 'var(--font-body)', fontSize: 14.5, lineHeight: 1.6, color: 'var(--text-secondary)' }}>{t(j.body)}</p>
        <ul className="list-none p-0" style={{ margin: '0 0 22px', display: 'flex', flexDirection: 'column', gap: 9 }}>
          {j.features.map(f => (
            <li key={f} className="flex items-start" style={{ gap: 9, fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-primary)' }}>
              <Check className="shrink-0" style={{ width: 16, height: 16, marginTop: 2, color: j.strip }} /> {t(f)}
            </li>
          ))}
        </ul>
        <button
          onClick={() => onChoose(j.id, j.persona)}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-semibold text-sm transition-all hover:opacity-90"
          style={j.tier === 'pro'
            ? { background: 'var(--accent)', color: 'var(--accent-contrast)' }
            : { background: 'transparent', color: 'var(--accent)', border: '1px solid var(--accent)' }}
        >
          {t(j.cta)} <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}

export default function Landing({ onChoose, onSignIn, onLanded, onOpenLandingZone, onOpenEngineRoom }) {
  const { t, lang, setLang } = useLang()
  const { user } = useAuth()
  const isMobile = useIsMobile()
  return (
    <div className="min-h-screen">
      <header
        className="sticky top-0 z-40 flex items-center justify-between gap-2"
        style={{ background: 'var(--bg-header)', borderBottom: '2px solid var(--border-header)', padding: isMobile ? '12px 16px' : '14px 36px' }}
      >
        <div className="flex items-center" style={{ gap: 11 }}>
          <div className="cc-believe flex items-center justify-center"
            style={{ width: 36, height: 36, borderRadius: 'var(--radius-sm)', background: '#fbbf24', color: '#2c1f14', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 18 }}>CC</div>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 23, color: '#fef9ec', letterSpacing: '.03em', whiteSpace: 'nowrap' }}>Career Coach</span>
        </div>
        <div className="flex items-center gap-3">
          {/* Language switch — right up front so a first-timer can flip locale. */}
          <div className="flex items-center rounded-md overflow-hidden" style={{ border: '1px solid var(--border-header)' }}>
            {[['en', 'EN', '🇺🇸'], ['pt', 'PT', '🇧🇷']].map(([code, label, flag]) => (
              <button
                key={code}
                onClick={() => setLang(code)}
                aria-pressed={lang === code}
                aria-label={code === 'pt' ? 'Português (Brasil)' : 'English (US)'}
                className="flex items-center gap-1 px-2 py-1 text-xs font-bold transition-colors"
                style={lang === code ? { background: '#fbbf24', color: '#2c1f14' } : { color: 'var(--text-header-muted)' }}
              >
                {/* On phones, flags alone toggle locale — drops the EN/PT text so
                    the header has room to breathe. */}
                <span aria-hidden="true" style={{ fontSize: isMobile ? 15 : 13 }}>{flag}</span>{!isMobile && <> {label}</>}
              </button>
            ))}
          </div>
          {/* Signed in → a "Synced" cloud badge (matches the in-app GenieMenu);
              signed out → the plain Sign in link. Both open the account modal. */}
          {user ? (
            <button
              onClick={onSignIn}
              title={t('Synced to your account')}
              aria-label={t('Synced to your account')}
              className="flex items-center gap-1.5 text-sm font-medium hover:opacity-80 transition-opacity"
              style={{ color: '#6ee7b7' }}
            >
              <Cloud className="w-4 h-4" /> {t('Synced')}
            </button>
          ) : isMobile ? (
            /* Phones: the cloud "sign in to sync" glyph instead of text, to keep
               the header from crowding. */
            <button
              onClick={onSignIn}
              title={t('Sign in')}
              aria-label={t('Sign in')}
              className="shrink-0 w-9 h-9 flex items-center justify-center rounded-full active:opacity-60"
              style={{ color: 'var(--text-header-muted)' }}
            >
              <CloudOff className="w-5 h-5" />
            </button>
          ) : (
            <button onClick={onSignIn} className="text-sm font-medium hover:opacity-80 transition-opacity" style={{ color: 'var(--text-header-muted)' }}>
              {t('Sign in')}
            </button>
          )}
        </div>
      </header>

      <section className="text-center mx-auto" style={{ padding: isMobile ? '64px 24px 30px' : '18px 24px 18px', maxWidth: 760 }}>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold" style={{ marginBottom: 18, background: 'var(--surface-tint)', color: 'var(--text-tint)', border: '1px solid var(--border-tint)' }}>
          <Sparkles className="w-3 h-3" /> {t('Pay it forward · AI for Good')}
        </span>
        {/* The H1 doubles as the first clause of the official tagline. */}
        <h1 style={{ margin: '0 0 14px', fontFamily: 'var(--font-display)', fontSize: 58, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.02 }}>{t('Choose your journey')}</h1>
        <p className="mx-auto" style={{ maxWidth: 540, fontFamily: 'var(--font-body)', fontSize: 17, lineHeight: 1.6, color: 'var(--text-secondary)' }}>
          {t('Publish your website, score your resume, get interview ready, all free — pay it forward for the next person on the journey. #AIforGood')}
        </p>
      </section>

      <section className="flex justify-center items-stretch flex-wrap" style={{ gap: 22, padding: isMobile ? '20px 36px' : '6px 36px 20px' }}>
        {JOURNEYS.map((j, i) => <JourneyCard key={j.persona} j={j} i={i} onChoose={onChoose} />)}
      </section>

      <section className="mx-auto" style={{ maxWidth: 880, margin: '40px auto 70px', padding: '0 36px' }}>
        <div className="flex items-center flex-wrap" style={{ background: 'var(--surface-tint)', border: '1px solid var(--border-tint)', borderRadius: 'var(--radius-lg)', padding: '26px 30px', gap: 22 }}>
          <span style={{ fontSize: 40, lineHeight: 1 }}>🎉</span>
          <div className="flex-1" style={{ minWidth: 260 }}>
            <h3 style={{ margin: '0 0 5px', fontFamily: 'var(--font-display)', fontSize: 26, color: 'var(--text-tint)' }}>{t("I'm rooting for you!")} {t('Free until you land the job')}</h3>
            <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: 14.5, lineHeight: 1.6, color: 'var(--text-tint)', opacity: 0.85 }}>
              {t('Every candidate tool is free — no limits, no paywall. When you get the offer, come back and donate to fund the next person’s search.')}
            </p>
          </div>
          {onLanded && (
            <button
              onClick={onLanded}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg font-semibold text-sm transition-all hover:opacity-90 whitespace-nowrap"
              style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}
            >
              <span style={{ fontSize: 15 }}>🎉</span> {t('I landed the job')}
            </button>
          )}
        </div>
      </section>

      {/* The Landing Zone lip — a post-it corner peeling back over cork. */}
      {onOpenLandingZone && <LandingZoneLip onOpen={onOpenLandingZone} />}
      {/* The Engine Room lip — its bottom-left mirror, peeling to the books. */}
      {onOpenEngineRoom && <EngineLip onOpen={onOpenEngineRoom} />}
    </div>
  )
}
