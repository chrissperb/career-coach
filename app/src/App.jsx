import { useState, useEffect } from 'react'
import { User as UserIcon, Plus } from 'lucide-react'
import AnalysisView from './components/AnalysisView.jsx'
import InterviewPrepView from './components/InterviewPrepView.jsx'
import BuilderView from './components/BuilderView.jsx'
import NewAnalysisModal from './components/NewAnalysisModal.jsx'
import RecruiterLogin from './components/RecruiterLogin.jsx'
import RecruiterApp from './components/RecruiterApp.jsx'
import EngineRoom from './components/EngineRoom.jsx'
import Classifieds from './components/Classifieds.jsx'
import { FIRMS } from './data/v3seed.js'
import Landing from './components/Landing.jsx'
import AnalysisPicker from './components/AnalysisPicker.jsx'
import Tour, { TOUR_FLAG } from './components/Tour.jsx'
import Companion, { COMPANION_FLAG } from './components/Companion.jsx'
import SignInModal from './components/SignIn.jsx'
import GenieMenu from './components/GenieMenu.jsx'
import MobileTopBar from './components/MobileTopBar.jsx'
import MobileTabBar from './components/MobileTabBar.jsx'
import MobileMenuSheet from './components/MobileMenuSheet.jsx'
import MobileSwipeArea from './components/MobileSwipeArea.jsx'
import useIsMobile from './hooks/useIsMobile.js'
import Upgrade from './components/Upgrade.jsx'
import RolePrompt from './components/RolePrompt.jsx'
import { useLang } from './i18n.jsx'
import { useAuth } from './auth.jsx'
import { usePro } from './pro.jsx'
import { pullAnalyses, pushAnalysis } from './lib/analysesSync.js'
import { overallScore } from './lib/score.js'
import { track, setAnalyticsUser } from './lib/analytics.js'
import PayItForward from './components/PayItForward.jsx'
import CorkBoard from './components/CorkBoard.jsx'
import ThePost from './components/ThePost.jsx'
import seedCapTech from './data/seed_captech.json'
import seedMsTpm from './data/seed_ms_tpm.json'

// Watermarked sample analyses shown while a visitor is just browsing around.
// They retire as soon as the user runs a real analysis of their own.
const SEED_ANALYSES = [seedCapTech, seedMsTpm]
// Includes the retired original sample so returning visitors' stored copy is
// treated as a sample too (and replaced by the current pair).
const SAMPLE_IDS = new Set([...SEED_ANALYSES.map(a => a.id), 'fernando_ms_consulting_pm_2026'])

const STORAGE_KEY = 'career_coach_analyses'
const ROUTE_KEY = 'cc_route'   // 'candidate' | 'recruiter' — journey is sticky
const HIDDEN_KEY = 'cc_hidden_analyses'   // ids the user has set aside (not deleted)

function loadHidden() {
  try {
    const parsed = JSON.parse(localStorage.getItem(HIDDEN_KEY) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch { return [] }
}

const TOUR_STEPS = [
  { target: 'nav', title: 'Welcome to Career Coach', body: 'Your Job Match, Interview Prep, and Builder — plus starting a New Analysis. Let me show you around.' },
  { target: 'gauge', tab: 'analysis', title: 'Your match score', body: 'An at-a-glance score of how well the candidate fits this role, based on every responsibility and qualification.' },
  { target: 'summary', tab: 'analysis', title: 'Recruiter-ready snapshot', body: 'A clear fit verdict, top strengths, and areas to address — easy to share with a candidate or hiring team.' },
  { target: 'filters', tab: 'analysis', title: 'Drill into the detail', body: 'Filter by responsibilities, required vs preferred quals, or score.' },
  { target: 'assessment-card', tab: 'analysis', title: 'Work each post-it card', body: 'Every requirement is a card. Adjust your own match score with the dots, see the exact resume evidence backing each one, and jot notes to prep — everything saves automatically. Tap a card to expand full detail and interview talking points.' },
  { target: 'cue-cards', tab: 'interview', title: 'Smart questions to ask', body: 'Tailored questions to ask your interviewer. Pin your favorites as cue cards for the actual call.' },
  { target: 'hot-seat', tab: 'interview', title: 'The questions coming your way', body: '“Are you ready for this?” flips the table: the questions they’ll likely ask YOU, one card at a time — tap to see your best angle on the back.' },
  { target: 'interview-mode', tab: 'interview', title: 'Practice live', body: 'Interview Mode puts you on camera with AI interviewers who ask questions out loud — answer by voice, just like the real thing.' },
  { target: 'upskilling', tab: 'interview', title: 'Close your gaps', body: 'Upskilling turns your weaker matches into a focus board — swipe across severity tiers and build a plan to get role-ready.' },
  { target: 'prep-package', tab: 'interview', title: 'Your Special Delivery dossier', body: 'The Prep Package: add who you’re meeting and get a tailored game plan you can review right before the call.' },
  { target: 'builder-tools', tab: 'builder', title: 'Build your résumé & website', body: 'The Builder writes an ATS-ready résumé (pick layout, color, and tailoring) and a personal website from the same material. Everything you build lands in your saved résumés.' },
  { target: 'new-analysis-btn', tab: 'analysis', title: 'Analyze your own', body: 'Start a new analysis anytime from here — drop in a job post and your résumé, and we’ll score the fit.' },
]

// Repair any partial/malformed analysis so a missing array can't crash the app.
function normalizeAnalysis(a) {
  if (!a || typeof a !== 'object' || !a.id) return null
  return {
    ...a,
    metadata: a.metadata || {},
    responsibilities: Array.isArray(a.responsibilities) ? a.responsibilities : [],
    requiredQualifications: Array.isArray(a.requiredQualifications) ? a.requiredQualifications : [],
    preferredQualifications: Array.isArray(a.preferredQualifications) ? a.preferredQualifications : [],
  }
}

function loadAnalyses() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored)
      if (Array.isArray(parsed)) {
        const clean = parsed.map(normalizeAnalysis).filter(Boolean)
        // The samples ride along only until the user has real analyses of their own.
        const real = clean.filter(a => !SAMPLE_IDS.has(a.id))
        if (real.length > 0) return real
      }
    }
  } catch {}
  return SEED_ANALYSES
}

function saveAnalyses(analyses) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(analyses))
}

export default function App() {
  // Journey routing — 'landing' on first run, then sticky to the chosen space.
  const [route, setRoute] = useState(() => localStorage.getItem(ROUTE_KEY) || 'landing')
  const [activeTab, setActiveTab] = useState('analysis')   // analysis | interview | builder
  const [newAnalysisOpen, setNewAnalysisOpen] = useState(false)
  const [analyses, setAnalyses] = useState(() => loadAnalyses())
  const [activeAnalysisId, setActiveAnalysisId] = useState(() => loadAnalyses()[0]?.id)
  const [hiddenIds, setHiddenIds] = useState(() => loadHidden())
  // Dark mode is the default; only an explicit opt-out ('false') shows light.
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('darkMode') !== 'false')
  const [showTour, setShowTour] = useState(false)
  const [companion, setCompanion] = useState(() => localStorage.getItem(COMPANION_FLAG)) // null | 'true' | 'false'
  const [companionInvite, setCompanionInvite] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showUpgrade, setShowUpgrade] = useState(false)
  // Native mobile shell — swaps only the chrome (top bar + bottom nav + a
  // controls sheet) on phones; the desktop shell renders untouched at ≥640px.
  const isMobile = useIsMobile()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [slideDir, setSlideDir] = useState(0)   // tab-change direction: -1 back · 0 none · 1 forward
  const [recruiterCandidate, setRecruiterCandidate] = useState(null)
  // Recruiter Mode (Enterprise) — the authed firm survives a refresh by id.
  const [recruiterFirm, setRecruiterFirm] = useState(() => {
    try { return FIRMS.find(f => f.id === localStorage.getItem('cc_recruiter_firm')) || null } catch { return null }
  })
  // v3 overlays: The Engine Room (public, from the landing's bottom-left lip)
  // and Classifieds (candidate-only, from a Coach's Lamp puck).
  const [engineRoomOpen, setEngineRoomOpen] = useState(false)
  const [classifiedsOpen, setClassifiedsOpen] = useState(false)
  // Pay it forward — "I landed the job" modal + The Landing Zone board.
  const [pifOpen, setPifOpen] = useState(false)
  const [pifPreselect, setPifPreselect] = useState(null)
  const [landingZoneOpen, setLandingZoneOpen] = useState(false)
  const [thePostOpen, setThePostOpen] = useState(false)
  const [interviewIntent, setInterviewIntent] = useState(null) // e.g. 'upskilling' from the Analysis CTA
  // Bumped when "Interview Prep" is clicked while already active — remounts the
  // view so it always returns to the section's landing page.
  const [interviewEpoch, setInterviewEpoch] = useState(0)
  const { lang, setLang, t } = useLang()
  const { user, enabled: authEnabled, signInWithGoogle } = useAuth()
  const { isPro, refreshPro } = usePro()

  // Paywall tabled for candidate tools (free + pay-it-forward); the only paywall
  // is Recruiter Mode. Pro menu items just open their environment.
  function proAction(action) {
    action()
  }

  // The brand mark returns to "Choose your journey".
  function goToLanding() {
    setRoute('landing')
    try { localStorage.removeItem(ROUTE_KEY) } catch {}
  }

  // Pick a journey on the landing page → enter that space (sticky).
  function chooseJourney(journeyId, persona) {
    if (journeyId === 'recruiter') {
      setRoute('recruiter')
      try { localStorage.setItem(ROUTE_KEY, 'recruiter') } catch {}
      track('journey_chosen', { journey: 'recruiter' })
      return
    }
    // Candidate: The Comeback → Builder, The Job Search → Analysis.
    const initialTab = persona === 'comeback' ? 'builder' : 'analysis'
    setActiveTab(initialTab)
    setRoute('candidate')
    try { localStorage.setItem(ROUTE_KEY, 'candidate') } catch {}
    track('journey_chosen', { journey: persona })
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

  // Auto-launch the tour the first time a candidate enters the app (not on landing).
  useEffect(() => {
    if (route !== 'candidate') return
    try { if (!localStorage.getItem(TOUR_FLAG)) setShowTour(true) } catch {}
  }, [route])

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
          if (SAMPLE_IDS.has(a.id)) continue       // never sync the samples
          if (!byId.has(a.id)) { byId.set(a.id, a); pushAnalysis(a) }
        }
        const merged = [...byId.values()]
        const final = merged.length ? merged : SEED_ANALYSES
        saveAnalyses(final)
        if (!final.some(a => a.id === activeAnalysisId)) setActiveAnalysisId(final[0]?.id)
        return final
      })
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  const activeAnalysis = analyses.find(a => a.id === activeAnalysisId) || analyses[0]
  const isSample = SAMPLE_IDS.has(activeAnalysis?.id)

  function updateAnalysis(updatedAnalysis) {
    const updated = analyses.map(a => a.id === updatedAnalysis.id ? updatedAnalysis : a)
    setAnalyses(updated)
    saveAnalyses(updated)
    if (user && !SAMPLE_IDS.has(updatedAnalysis.id)) pushAnalysis(updatedAnalysis)
  }

  // Re-run from the Résumé Builder: the tailored résumé re-scored against the
  // same job. Replaces this job's analysis in place (same id) and jumps to the
  // Job Match tab so the lift shows on the very card they came from.
  function rerunAnalysisInPlace(merged) {
    updateAnalysis(merged)
    setActiveAnalysisId(merged.id)
    setActiveTab('analysis')
    track('analysis_rerun', { score: overallScore(merged) })
  }

  function addAnalysis(newAnalysis) {
    // The first real analysis retires the built-in samples from the list.
    const updated = [newAnalysis, ...analyses.filter(a => !SAMPLE_IDS.has(a.id))]
    setAnalyses(updated)
    setActiveAnalysisId(newAnalysis.id)
    saveAnalyses(updated)
    setNewAnalysisOpen(false)
    setActiveTab('analysis')
    track('analysis_run', { score: overallScore(newAnalysis) })
    if (user) pushAnalysis(newAnalysis)
  }

  // Set a job aside (hidden, not deleted) — keeps the picker tidy once you've
  // applied to dozens. If it was the active one, fall back to the next visible.
  function hideAnalysis(id) {
    setHiddenIds(prev => {
      const next = prev.includes(id) ? prev : [...prev, id]
      try { localStorage.setItem(HIDDEN_KEY, JSON.stringify(next)) } catch {}
      return next
    })
    if (id === activeAnalysisId) {
      const fallback = analyses.find(a => a.id !== id && !hiddenIds.includes(a.id))
      if (fallback) setActiveAnalysisId(fallback.id)
    }
  }

  // Bring one set-aside job back to the list.
  function showAnalysis(id) {
    setHiddenIds(prev => {
      const next = prev.filter(x => x !== id)
      try { next.length ? localStorage.setItem(HIDDEN_KEY, JSON.stringify(next)) : localStorage.removeItem(HIDDEN_KEY) } catch {}
      return next
    })
  }

  // Sign in to sync — the single account modal (handles signed-out + signed-in).
  function openSignIn() {
    setShowSettings(true)
  }

  // "I landed the job" — pay-it-forward flow (landing band + picker footer).
  function openLanded(analysisId) {
    setPifPreselect(analysisId || null)
    setPifOpen(true)
  }
  const pifModal = pifOpen && (
    <PayItForward
      analyses={analyses}
      sampleIds={SAMPLE_IDS}
      preselectId={pifPreselect}
      onClose={() => setPifOpen(false)}
      onOpenLandingZone={() => setLandingZoneOpen(true)}
    />
  )
  const landingZone = landingZoneOpen && <CorkBoard onClose={() => setLandingZoneOpen(false)} />

  // ── Journey landing (entry) ───────────────────────────────────────────────
  if (route === 'landing') {
    return (
      <>
        <Landing onChoose={chooseJourney} onSignIn={openSignIn} onLanded={() => openLanded()} onOpenLandingZone={() => setLandingZoneOpen(true)} onOpenEngineRoom={() => { setEngineRoomOpen(true); track('engine_room_opened') }} />
        {showSettings && <SignInModal onClose={() => setShowSettings(false)} />}
        {pifModal}
        {landingZone}
        {engineRoomOpen && <EngineRoom onClose={() => setEngineRoomOpen(false)} />}
      </>
    )
  }

  // ── Recruiter Mode (Enterprise, persona 3 — sticky). v3: firm-first login
  //    gate → the firm-branded workspace (Pipeline / Talent Pool / Bullseye).
  //    The earlier RecruiterWorkspace remains in the repo, no longer routed. ──
  if (route === 'recruiter') {
    const exitToLanding = () => { setRoute('landing'); try { localStorage.removeItem(ROUTE_KEY) } catch {} }
    const setFirm = f => {
      setRecruiterFirm(f)
      try { f ? localStorage.setItem('cc_recruiter_firm', f.id) : localStorage.removeItem('cc_recruiter_firm') } catch {}
    }
    return (
      <>
        {!recruiterFirm ? (
          <div className="min-h-screen" style={{ background: 'var(--bg-page)', backgroundImage: 'radial-gradient(circle, var(--bg-page-dot) 1px, transparent 1px)', backgroundSize: 'var(--dot-grid-size) var(--dot-grid-size)' }}>
            <RecruiterLogin onAuthed={f => { setFirm(f); track('recruiter_firm_authed', { firm: f.id }) }} onClose={exitToLanding} />
          </div>
        ) : (
          <RecruiterApp
            firm={recruiterFirm}
            onExit={exitToLanding}
            onSignOut={() => setFirm(null)}
            onWorkAs={candidate => {
              setRecruiterCandidate(candidate)
              setRoute('candidate'); setActiveTab('analysis')
            }}
          />
        )}
        <GenieMenu
          t={t} darkMode={darkMode} onToggleTheme={() => setDarkMode(d => !d)}
          lang={lang} onToggleLang={() => setLang(lang === 'pt' ? 'en' : 'pt')}
          companion={companion} onToggleCompanion={setCompanionMode} onTour={() => {}}
          onThePost={() => setThePostOpen(true)}
          authEnabled={authEnabled} user={user}
          onSync={() => setShowSettings(true)}
          onSettings={() => setShowSettings(true)} isPro={isPro}
        />
        {showSettings && <SignInModal onClose={() => setShowSettings(false)} />}
        {thePostOpen && <ThePost onClose={() => setThePostOpen(false)} />}
      </>
    )
  }

  // ── Candidate app shell ───────────────────────────────────────────────────
  const tabs = [
    { id: 'analysis', label: 'Job Match' },
    { id: 'interview', label: 'Interview Prep' },
    { id: 'builder', label: 'Builder' },
  ]

  // Mobile tab navigation (bottom bar + swipe). Tracks direction so the incoming
  // view slides in from the correct side. Desktop uses its own inline nav
  // handler and is unaffected by this.
  const tabIndex = tabs.findIndex(x => x.id === activeTab)
  function goToTab(id) {
    const to = tabs.findIndex(x => x.id === id)
    if (to === tabIndex) {
      if (id === 'interview') setInterviewEpoch(e => e + 1)   // re-tap returns to the section home
      return
    }
    setSlideDir(to > tabIndex ? 1 : -1)
    setActiveTab(id)
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Desktop top bar — rendered exactly as before; on phones the native
          MobileTopBar takes its place (this block simply doesn't mount). */}
      {!isMobile && (
      <header
        className="px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-4 sticky top-0 z-40"
        style={{ background: 'var(--bg-header)', borderBottom: '2px solid var(--border-header)' }}
      >
        {/* Brand row — on mobile the job picker rides alongside it to save a row. */}
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={goToLanding}
            title={t('Back to journeys')}
            className="flex items-center gap-3 hover:opacity-90 transition-opacity"
          >
            <div
              className="cc-believe w-8 h-8 rounded flex items-center justify-center text-sm font-bold shrink-0"
              style={{ background: '#fbbf24', color: '#2c1f14', fontFamily: 'Caveat, cursive', fontSize: '16px', fontWeight: 700 }}
            >
              CC
            </div>
            <span className="font-semibold" style={{ color: '#fef9ec', fontFamily: 'Caveat, cursive', fontSize: '20px', letterSpacing: '0.03em' }}>
              Career Coach
            </span>
          </button>
          {analyses.length > 0 && (
            <div className="sm:hidden" style={{ perspective: '500px' }}>
              <AnalysisPicker analyses={analyses} activeId={activeAnalysisId} onSelect={setActiveAnalysisId} hiddenIds={hiddenIds} onHide={hideAnalysis} onShow={showAnalysis} sampleIds={SAMPLE_IDS} onLanded={openLanded} />
            </div>
          )}
        </div>

        <nav
          className="flex items-center gap-0.5 p-1 rounded-lg overflow-x-auto no-scrollbar self-stretch sm:self-auto"
          style={{ background: 'var(--bg-header-nav)' }}
          data-tour="nav"
        >
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => {
                if (tab.id === 'interview' && activeTab === 'interview') setInterviewEpoch(e => e + 1)
                setActiveTab(tab.id)
              }}
              className="px-4 py-2 rounded-md text-sm font-semibold transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap"
              style={activeTab === tab.id
                ? { background: '#fbbf24', color: '#2c1f14' }
                : { color: 'var(--text-header-muted)' }
              }
            >
              {t(tab.label)}
            </button>
          ))}
        </nav>

        {/* Right cluster: "+ New analysis" trigger + the signature job picker. */}
        <div className="flex items-center gap-2.5" style={{ perspective: '500px' }}>
          {/* A bold "+" that rolls left and unveils its label on hover/focus.
              The button is absolute inside a fixed-size box and anchored to the
              right edge, so it grows leftward into empty space — the header tabs
              never shift. */}
          <div className="relative shrink-0" style={{ width: 36, height: 36 }}>
            <button
              data-tour="new-analysis-btn"
              onClick={() => setNewAnalysisOpen(true)}
              title={t('New analysis')}
              aria-label={t('New analysis')}
              className="group absolute right-0 top-0 h-9 inline-flex items-center rounded-full pl-2 pr-2 hover:pr-3.5 focus-visible:pr-3.5 font-semibold overflow-hidden transition-all duration-300 ease-out"
              style={{ background: '#fbbf24', color: '#2c1f14' }}
            >
              <Plus className="w-5 h-5 shrink-0 transition-transform duration-300 ease-out group-hover:-rotate-[360deg] group-focus-visible:-rotate-[360deg]" strokeWidth={2.5} />
              <span className="overflow-hidden whitespace-nowrap text-sm max-w-0 opacity-0 ml-0 group-hover:max-w-[130px] group-hover:opacity-100 group-hover:ml-1.5 group-focus-visible:max-w-[130px] group-focus-visible:opacity-100 group-focus-visible:ml-1.5 transition-all duration-300 ease-out">
                {t('New analysis')}
              </span>
            </button>
          </div>
          {analyses.length > 0 && (
            <AnalysisPicker analyses={analyses} activeId={activeAnalysisId} onSelect={setActiveAnalysisId} hiddenIds={hiddenIds} onHide={hideAnalysis} onShow={showAnalysis} sampleIds={SAMPLE_IDS} onLanded={openLanded} />
          )}
        </div>
      </header>
      )}

      {/* Native mobile top bar — brand · job picker · controls sheet. */}
      {isMobile && (
        <MobileTopBar
          t={t}
          onBrand={goToLanding}
          analyses={analyses}
          activeAnalysisId={activeAnalysisId}
          onSelect={setActiveAnalysisId}
          hiddenIds={hiddenIds}
          onHide={hideAnalysis}
          onShow={showAnalysis}
          sampleIds={SAMPLE_IDS}
          onLanded={openLanded}
        />
      )}

      {/* The Coach's Lamp — desktop floating control wheel. On phones its
          actions live in the MobileMenuSheet instead. */}
      {!isMobile && (
      <GenieMenu
        t={t}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode(d => !d)}
        lang={lang}
        onToggleLang={() => setLang(lang === 'pt' ? 'en' : 'pt')}
        companion={companion}
        onToggleCompanion={setCompanionMode}
        onTour={() => setShowTour(true)}
        onThePost={() => setThePostOpen(true)}
        onClassifieds={() => { setClassifiedsOpen(true); track('classifieds_opened') }}
        authEnabled={authEnabled}
        user={user}
        onSync={() => (user ? setShowSettings(true) : openSignIn())}
        onSettings={() => setShowSettings(true)}
        isPro={isPro}
      />
      )}

      {recruiterCandidate && (
        <div className="px-6 py-2 flex items-center justify-between text-sm" style={{ background: '#1e3a8a', color: '#dbeafe' }}>
          <span className="flex items-center gap-2">
            <UserIcon className="w-4 h-4" /> {t('Recruiter Mode — working on behalf of')} <strong>{recruiterCandidate}</strong>
            {activeAnalysis && <span className="opacity-80">· {activeAnalysis.metadata?.jobTitle} · {overallScore(activeAnalysis) ?? 0}% {t('match')}</span>}
          </span>
          <button onClick={() => { setRecruiterCandidate(null); setRoute('recruiter') }} className="text-xs underline hover:opacity-80">{t('Exit recruiter mode')}</button>
        </div>
      )}

      <main className={`flex-1${isMobile ? ' cc-mobile-main' : ''}`}>
        {(() => {
          const content = (
            <>
              {activeTab === 'analysis' && activeAnalysis && (
                <AnalysisView
                  analysis={activeAnalysis}
                  onUpdate={updateAnalysis}
                  isSample={isSample}
                  onStartNew={() => setNewAnalysisOpen(true)}
                  onUpskill={() => { setInterviewIntent('upskilling'); setActiveTab('interview') }}
                  onPrep={() => setActiveTab('interview')}
                />
              )}
              {activeTab === 'interview' && activeAnalysis && (
                <InterviewPrepView
                  key={interviewEpoch}
                  analysis={activeAnalysis}
                  isSample={isSample}
                  onOpenSettings={() => setShowSettings(true)}
                  onUpdate={updateAnalysis}
                  openIntent={interviewIntent}
                  onIntentConsumed={() => setInterviewIntent(null)}
                  onStartNew={() => setNewAnalysisOpen(true)}
                />
              )}
              {activeTab === 'builder' && activeAnalysis && (
                <BuilderView analysis={activeAnalysis} isSample={isSample} onOpenSettings={() => setShowSettings(true)} onRerunAnalysis={rerunAnalysisInPlace} />
              )}
            </>
          )
          // Desktop renders the content exactly as before. On phones it's wrapped
          // in a swipe area, with the incoming tab sliding in from the swipe's side.
          if (!isMobile) return content
          return (
            <MobileSwipeArea
              onNext={() => goToTab(tabs[Math.min(tabIndex + 1, tabs.length - 1)].id)}
              onPrev={() => goToTab(tabs[Math.max(tabIndex - 1, 0)].id)}
              canNext={tabIndex < tabs.length - 1}
              canPrev={tabIndex > 0}
            >
              <div key={activeTab} className={slideDir > 0 ? 'cc-enter-next' : slideDir < 0 ? 'cc-enter-prev' : ''}>
                {content}
              </div>
            </MobileSwipeArea>
          )
        })()}
      </main>

      {/* New Analysis — pop-up modal (capture JD + résumé → storytelling loader). */}
      {newAnalysisOpen && (
        <NewAnalysisModal onClose={() => setNewAnalysisOpen(false)} onComplete={addAnalysis} />
      )}

      {/* Classifieds — the newspaper of jobs matched to your résumé (candidate
          only); circled ads run through the same analysis pipeline. */}
      {classifiedsOpen && (
        <Classifieds onClose={() => setClassifiedsOpen(false)} onAnalyzed={addAnalysis} fallbackResume={activeAnalysis?.sourceResume} />
      )}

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

      {showSettings && <SignInModal onClose={() => setShowSettings(false)} />}
      {showUpgrade && <Upgrade onClose={() => setShowUpgrade(false)} />}
      {pifModal}
      {landingZone}
      {thePostOpen && <ThePost onClose={() => setThePostOpen(false)} />}
      {authEnabled && route === 'candidate' && <RolePrompt active={!showTour && !showSettings && !showUpgrade} />}

      {/* Native mobile navigation — fixed bottom tab bar + the controls sheet. */}
      {isMobile && (
        <MobileTabBar
          tabs={tabs}
          activeTab={activeTab}
          onSelect={goToTab}
          onMenu={() => setMobileMenuOpen(true)}
          onNewAnalysis={() => setNewAnalysisOpen(true)}
          t={t}
        />
      )}
      {isMobile && (
        <MobileMenuSheet
          open={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
          t={t}
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode(d => !d)}
          lang={lang}
          onToggleLang={() => setLang(lang === 'pt' ? 'en' : 'pt')}
          companion={companion}
          onToggleCompanion={setCompanionMode}
          onTour={() => setShowTour(true)}
          user={user}
          onSync={() => (user ? setShowSettings(true) : openSignIn())}
          onThePost={() => setThePostOpen(true)}
          onClassifieds={() => { setClassifiedsOpen(true); track('classifieds_opened') }}
        />
      )}
    </div>
  )
}
