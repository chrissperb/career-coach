import { useState, useEffect } from 'react'
import { Moon, Sun } from 'lucide-react'
import AnalysisView from './components/AnalysisView.jsx'
import InterviewPrepView from './components/InterviewPrepView.jsx'
import NewAnalysisView from './components/NewAnalysisView.jsx'
import seedData from './data/seed_analysis.json'

const STORAGE_KEY = 'career_coach_analyses'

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
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('darkMode') === 'true')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
    localStorage.setItem('darkMode', darkMode)
  }, [darkMode])

  const activeAnalysis = analyses.find(a => a.id === activeAnalysisId) || analyses[0]

  function updateAnalysis(updatedAnalysis) {
    const updated = analyses.map(a => a.id === updatedAnalysis.id ? updatedAnalysis : a)
    setAnalyses(updated)
    saveAnalyses(updated)
  }

  function addAnalysis(newAnalysis) {
    const updated = [newAnalysis, ...analyses]
    setAnalyses(updated)
    setActiveAnalysisId(newAnalysis.id)
    saveAnalyses(updated)
    setActiveTab('analysis')
  }

  const tabs = [
    { id: 'analysis', label: 'Analysis' },
    { id: 'interview', label: 'Interview Prep' },
    { id: 'new', label: '+ New Analysis' },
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
        >
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="px-4 py-1.5 rounded-md text-sm font-medium transition-all"
              style={activeTab === tab.id
                ? { background: '#fbbf24', color: '#2c1f14' }
                : { color: 'var(--text-header-muted)' }
              }
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {analyses.length > 1 && (
            <select
              value={activeAnalysisId}
              onChange={e => setActiveAnalysisId(e.target.value)}
              className="rounded-lg px-3 py-1.5 text-sm focus:outline-none"
              style={{ background: 'var(--bg-header-nav)', border: '1px solid var(--border-header)', color: '#d4a56a' }}
            >
              {analyses.map(a => (
                <option key={a.id} value={a.id}>
                  {a.metadata.candidateName} — {a.metadata.jobTitle}
                </option>
              ))}
            </select>
          )}

          {/* Dark / Light toggle */}
          <button
            onClick={() => setDarkMode(d => !d)}
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-8 h-8 rounded-lg flex items-center justify-center transition-all hover:opacity-80"
            style={{ background: 'var(--bg-header-nav)', border: '1px solid var(--border-header)', color: '#d4a56a' }}
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <main className="flex-1">
        {activeTab === 'analysis' && activeAnalysis && (
          <AnalysisView analysis={activeAnalysis} onUpdate={updateAnalysis} />
        )}
        {activeTab === 'interview' && activeAnalysis && (
          <InterviewPrepView analysis={activeAnalysis} />
        )}
        {activeTab === 'new' && (
          <NewAnalysisView onAnalysisCreated={addAnalysis} />
        )}
      </main>
    </div>
  )
}
