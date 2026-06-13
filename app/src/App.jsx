import { useState, useEffect } from 'react'
import { Moon, Sun, HelpCircle, Settings as SettingsIcon, User as UserIcon, Cloud, CloudOff, Sparkles, Compass } from 'lucide-react'
import AnalysisView from './components/AnalysisView.jsx'
import InterviewPrepView from './components/InterviewPrepView.jsx'
import ProView from './components/ProView.jsx'
import NewAnalysisView from './components/NewAnalysisView.jsx'
import AnalysisPicker from './components/AnalysisPicker.jsx'
import Tour, { TOUR_FLAG } from './components/Tour.jsx'
import Companion, { COMPANION_FLAG } from './components/Companion.jsx'
import SettingsModal from './components/Settings.jsx'
import Upgrade from './components/Upgrade.jsx'
import RolePrompt from './components/RolePrompt.jsx'
import { useLang } from './i18n.jsx'
import { useAuth } from './auth.jsx'
import { usePro } from './pro.jsx'
import { pullAnalyses, pushAnalysis } from './lib/analysesSync.js'
import { overallScore } from './lib/score.js'
import { track, setAnalyticsUser } from './lib/analytics.js'
import seedData from './data/seed_analysis.json'

const STORAGE_KEY = 'career_coach_analyses'

const TOUR_STEPS = [
  { target: 'nav', title: 'Welcome to Career Coach', body: 'Your match Analysis, Interview Prep, Pro tools, and starting a New Analysis. Let me show you around.' },
  { target: 'gauge', tab: 'analysis', title: 'Your match score', body: 'An at-a-glance score of how well the candidate fits this role, based on every responsibility and qualification.' },
  { target: 'summary', tab: 'analysis', title: 'Recruiter-ready snapshot', body: 'A clear fit verdict, top strengths, and areas to address — easy to share with a candidate or hiring team.' },
  { target: 'filters', tab: 'analysis', title: 'Drill into the detail', body: 'Filter by responsibilities, required vs preferred quals, or score.' },
  { target: 'assessment-card', tab: 'analysis', title: 'Work each post-it card', body: 'Every requirement is a card. Adjust your own match score with the dots, see the exact resume evidence backing each one, and jot notes to prep — everything saves automatically. Tap a card to expand full detail and interview talking points.' },
  { target: 'cue-cards', tab: 'interview', title: 'Smart questions to ask', body: 'Tailored questions to ask your interviewer. Pin your favorites as cue cards for the actual call.' },
  { target: 'interview-mode', tab: 'interview', title: 'Practice live', body: 'Interview Mode puts you on camera with AI interviewers who ask questions out loud — answer by voice, just like the real thing.' },
  { target: 'tab-new', tab: 'new', title: 'Analyze your own', body: 'When you are ready, paste a job description and your resume here to generate your own analysis.' },
]

function loadAnalyses() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored)
      if (parsed.length > 0) return parsed
    }
  } catch {}
  return [seedData]
}

function saveAnalyses(analyses) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(analyses))
}

export default function App() {
  const [activeTab, setActiveTab] = useState('analysis')
  const [analyses, setAnalyses] = useState(() => loadAnalyses())
  const [activeAnalysisId, setActiveAnalysisId] = useState(() => loadAnalyses()[0]?.id)
  // Dark mode is the default; only an explicit opt-out ('false') shows light.
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('darkMode') !== 'false')
  const [showTour, setShowTour] = useState(false)
  const [companion, setCompanion] = useState(() => localStorage.getItem(COMPANION_FLAG)) // null | 'true' | 'false'
  const [companionInvite, setCompanionInvite] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showUpgrade, setShowUpgrade] = useState(false)
  const [recruiterCandidate, setRecruiterCandidate] = useState(null)
  const [interviewIntent, setInterviewIntent] = useState(null) // e.g. 'upskilling' from the Analysis CTA
  const { lang, setLang, t } = useLang()
  const { user, enabled: authEnabled, signInWithGoogle } = useAuth()
  const { isPro, refreshPro } = usePro()

  // Paywall tabled for now: Pro menu items just open their environment. Sign-in
  // sync stays intact. (Re-enable the gate later by restoring the isPro check.)
  function proAction(action) {
    action()
  }

  // Returning from Stripe Checkout (?paid=1): poll for the entitlement, then clean the URL.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('paid') == null) return
    if (params.get('paid') === '1') {
      setShowUpgrade(true)
      let tries = 0
      const iv = setInterval(async () => { tries++; const pro = await refreshPro(); if (pro || tries > 6) clearInterval(iv) }, 1500)
    }
    const url = new URL(window.location.href); url.searchParams.delete('paid'); window.history.replaceState({}, '', url)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
    localStorage.setItem('darkMode', darkMode)
  }, [darkMode])

  // Usage funnel: which screen the user is on, and who they are.
  useEffect(() => { track('tab_view', { tab: activeTab }) }, [activeTab])
  useEffect(() => { setAnalyticsUser(user) }, [user])

  // Auto-launch the tour on first visit.
  useEffect(() => {
    try { if (!localStorage.getItem(TOUR_FLAG)) setShowTour(true) } catch {}
  }, [])

  function setCompanionMode(on) {
    const v = on ? 'true' : 'false'
    setCompanion(v)
    try { localStorage.setItem(COMPANION_FLAG, v) } catch {}
    track('companion_toggled', { on })
  }

  // When the first-run tour closes, offer Companion Mode (once, if undecided).
  function closeTour() {
    setShowTour(false)
    if (companion == null) setCompanionInvite(true)
  }

  // Pro: on sign-in, merge cloud analyses with local (push local-only up).
  useEffect(() => {
    if (!user) return
    let cancelled = false
    ;(async () => {
      const remote = await pullAnalyses()
      if (cancelled) return
      setAnalyses(prev => {
        const byId = new Map(remote.map(a => [a.id, a]))
        for (const a of prev) {
          if (a.id === seedData.id) continue       // never sync the sample
          if (!byId.has(a.id)) { byId.set(a.id, a); pushAnalysis(a) }
        }
        const merged = [...byId.values()]
        const final = merged.length ? merged : [seedData]
        saveAnalyses(final)
        if (!final.some(a => a.id === activeAnalysisId)) setActiveAnalysisId(final[0]?.id)
        return final
      })
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  const activeAnalysis = analyses.find(a => a.id === activeAnalysisId) || analyses[0]
  const isSample = activeAnalysis?.id === seedData.id

  function updateAnalysis(updatedAnalysis) {
    const updated = analyses.map(a => a.id === updatedAnalysis.id ? updatedAnalysis : a)
    setAnalyses(updated)
    saveAnalyses(updated)
    if (user && updatedAnalysis.id !== seedData.id) pushAnalysis(updatedAnalysis)
  }

  function addAnalysis(newAnalysis) {
    const updated = [newAnalysis, ...analyses]
    setAnalyses(updated)
    setActiveAnalysisId(newAnalysis.id)
    saveAnalyses(updated)
    setActiveTab('analysis')
    track('analysis_run', { score: overallScore(newAnalysis) })
    if (user) pushAnalysis(newAnalysis)
  }

  const tabs = [
    { id: 'analysis', label: 'Analysis' },
    { id: 'interview', label: 'Interview Prep' },
    { id: 'new', label: '+ New Analysis' },
    { id: 'pro', label: 'Pro' },
  ]

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top bar */}
      <header
        className="px-6 py-3 flex items-center justify-between sticky top-0 z-40"
        style={{ background: 'var(--bg-header)', borderBottom: '2px solid var(--border-header)' }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded flex items-center justify-center text-sm font-bold"
            style={{ background: '#fbbf24', color: '#2c1f14', fontFamily: 'Caveat, cursive', fontSize: '16px', fontWeight: 700 }}
          >
            CC
          </div>
          <span className="font-semibold" style={{ color: '#fef9ec', fontFamily: 'Caveat, cursive', fontSize: '20px', letterSpacing: '0.03em' }}>
            Career Coach
          </span>
        </div>

        <nav
          className="flex items-center gap-0.5 p-1 rounded-lg"
          style={{ background: 'var(--bg-header-nav)' }}
          data-tour="nav"
        >
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              data-tour={tab.id === 'new' ? 'tab-new' : undefined}
              className="px-4 py-2 rounded-md text-sm font-semibold transition-all flex items-center gap-1.5"
              style={activeTab === tab.id
                ? { background: '#fbbf24', color: '#2c1f14' }
                : { color: tab.id === 'pro' ? '#fbbf24' : 'var(--text-header-muted)' }
              }
            >
              {tab.id === 'pro' && <Sparkles className="w-3.5 h-3.5" style={{ fill: 'currentColor' }} />}
              {t(tab.label)}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2" style={{ perspective: '500px' }}>
          {analyses.length > 1 && (
            <AnalysisPicker analyses={analyses} activeId={activeAnalysisId} onSelect={setActiveAnalysisId} />
          )}

          {/* Sync status (Pro) */}
          {authEnabled && (
            <button
              onClick={() => (user ? setShowSettings(true) : signInWithGoogle())}
              title={user ? t('Synced to your account') : t('Sign in to sync across devices')}
              className="w-9 h-9 rounded-lg flex items-center justify-center transition-all hover:opacity-80"
              style={{ background: 'var(--bg-header-nav)', border: '1px solid var(--border-header)', color: user ? '#6ee7b7' : '#b8906a' }}
            >
              {user ? <Cloud className="w-4 h-4" /> : <CloudOff className="w-4 h-4" />}
            </button>
          )}

          {/* Take a tour */}
          <button
            onClick={() => setShowTour(true)}
            title={t('Take a tour')}
            className="w-9 h-9 rounded-lg flex items-center justify-center transition-all hover:opacity-80"
            style={{ background: 'var(--bg-header-nav)', border: '1px solid var(--border-header)', color: '#d4a56a' }}
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {/* Companion Mode toggle */}
          <button
            onClick={() => setCompanionMode(companion !== 'true')}
            title={companion === 'true' ? t('Companion Mode on — click to turn off') : t('Turn on Companion Mode')}
            aria-pressed={companion === 'true'}
            className="w-9 h-9 rounded-lg flex items-center justify-center transition-all hover:opacity-80"
            style={companion === 'true'
              ? { background: 'var(--accent)', border: '1px solid var(--accent)', color: 'var(--accent-contrast)' }
              : { background: 'var(--bg-header-nav)', border: '1px solid var(--border-header)', color: '#d4a56a' }}
          >
            <Compass className="w-4 h-4" />
          </button>

          {/* Dark / Light toggle */}
          <button
            onClick={() => setDarkMode(d => !d)}
            title={darkMode ? t('Switch to light mode') : t('Switch to dark mode')}
            className="w-9 h-9 rounded-lg flex items-center justify-center transition-all hover:opacity-80"
            style={{ background: 'var(--bg-header-nav)', border: '1px solid var(--border-header)', color: '#d4a56a' }}
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Language toggle EN / PT-BR (flag chip, flips on switch) */}
          <button
            key={lang}
            onClick={() => setLang(lang === 'pt' ? 'en' : 'pt')}
            title={lang === 'pt' ? t('Switch to English') : t('Switch to Portuguese')}
            className="flag-flip w-9 h-9 rounded-lg flex items-center justify-center transition-colors hover:opacity-80"
            style={{ background: 'var(--bg-header-nav)', border: '1px solid var(--border-header)' }}
          >
            <span aria-hidden="true" style={{ fontSize: '17px', lineHeight: 1 }}>
              {lang === 'pt' ? '🇧🇷' : '🇺🇸'}
            </span>
          </button>

          {/* Settings / account */}
          <button
            onClick={() => setShowSettings(true)}
            title={t('Settings')}
            className="h-9 px-2.5 rounded-lg flex items-center gap-1.5 transition-all hover:opacity-80"
            style={{ background: 'var(--bg-header-nav)', border: '1px solid var(--border-header)', color: '#d4a56a' }}
          >
            {authEnabled && user ? <UserIcon className="w-4 h-4" /> : <SettingsIcon className="w-4 h-4" />}
            {authEnabled && user && <span className="text-xs max-w-[80px] truncate">{user.email?.split('@')[0]}</span>}
            {isPro && <span className="text-[9px] font-bold uppercase tracking-wider px-1 py-0.5 rounded" style={{ background: '#fbbf24', color: '#2c1f14' }}>Pro</span>}
          </button>
        </div>
      </header>

      {recruiterCandidate && (
        <div className="px-6 py-2 flex items-center justify-between text-sm" style={{ background: '#1e3a8a', color: '#dbeafe' }}>
          <span className="flex items-center gap-2">
            <UserIcon className="w-4 h-4" /> {t('Recruiter Mode — working on behalf of')} <strong>{recruiterCandidate}</strong>
            {activeAnalysis && <span className="opacity-80">· {activeAnalysis.metadata?.jobTitle} · {overallScore(activeAnalysis) ?? 0}% {t('match')}</span>}
          </span>
          <button onClick={() => setRecruiterCandidate(null)} className="text-xs underline hover:opacity-80">{t('Exit recruiter mode')}</button>
        </div>
      )}

      <main className="flex-1">
        {activeTab === 'analysis' && activeAnalysis && (
          <AnalysisView
            analysis={activeAnalysis}
            onUpdate={updateAnalysis}
            isSample={isSample}
            onStartNew={() => setActiveTab('new')}
            onUpskill={() => { setInterviewIntent('upskilling'); setActiveTab('interview') }}
          />
        )}
        {activeTab === 'interview' && activeAnalysis && (
          <InterviewPrepView
            analysis={activeAnalysis}
            isSample={isSample}
            onOpenSettings={() => setShowSettings(true)}
            onUpdate={updateAnalysis}
            openIntent={interviewIntent}
            onIntentConsumed={() => setInterviewIntent(null)}
          />
        )}
        {activeTab === 'pro' && activeAnalysis && (
          <ProView
            analysis={activeAnalysis}
            onOpenSettings={() => setShowSettings(true)}
            proAction={proAction}
            analyses={analyses}
            onRecruiterPick={(id, candidate) => { setActiveAnalysisId(id); setRecruiterCandidate(candidate); setActiveTab('analysis') }}
          />
        )}
        {activeTab === 'new' && (
          <NewAnalysisView onAnalysisCreated={addAnalysis} onOpenSettings={() => setShowSettings(true)} analyses={analyses} />
        )}
      </main>

      {showTour && (
        <Tour
          steps={TOUR_STEPS}
          onNavigate={setActiveTab}
          onClose={closeTour}
        />
      )}

      <Companion
        enabled={companion === 'true'}
        activeTab={activeTab}
        invite={companionInvite}
        onDecide={setCompanionMode}
        onDismissInvite={() => setCompanionInvite(false)}
      />

      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
      {showUpgrade && <Upgrade onClose={() => setShowUpgrade(false)} />}
      {authEnabled && <RolePrompt active={!showTour && !showSettings && !showUpgrade} />}
    </div>
  )
}
