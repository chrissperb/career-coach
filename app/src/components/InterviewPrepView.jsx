import { useState, useRef, useEffect } from 'react'
import { Send, RefreshCw, Zap, ChevronRight } from 'lucide-react'

const STARTER_PROMPTS = [
  { label: 'Full Mock Interview', prompt: 'Let\'s do a full mock interview. Start by asking me your first question.' },
  { label: 'Governance & Standards', prompt: 'I want to practice questions about delivery governance, operating rhythm, and delivery standards.' },
  { label: 'AI & Agentic Solutions', prompt: 'Ask me questions about my AI agent work and how I\'d approach driving AI infusion in ISD delivery.' },
  { label: 'Risk Management', prompt: 'Let\'s focus on risk management, compliance, and my experience as team lead for the Americas segment.' },
  { label: 'Financial Excellence', prompt: 'I want to practice the financial management and operational excellence questions.' },
  { label: 'Stakeholder Stories', prompt: 'Help me refine my stakeholder management stories — especially executive-level influence examples.' },
  { label: 'Tell Me About Yourself', prompt: 'Start with "Tell me about yourself" and coach me on how to best position my background for this role.' },
  { label: 'Why This Role?', prompt: 'Ask me why I want this specific role and help me craft a compelling, authentic answer.' },
]

function buildSystemPrompt(analysis) {
  const { metadata, responsibilities, requiredQualifications, preferredQualifications } = analysis

  const respList = responsibilities.map(r => `- ${r.title}: ${r.description}`).join('\n')
  const qualList = [...requiredQualifications, ...preferredQualifications].map(q => `- ${q.title}`).join('\n')

  return `You are an experienced Microsoft hiring manager and career coach helping ${metadata.candidateName} prepare for a mock interview for the role of ${metadata.jobTitle} at ${metadata.company}.

ROLE CONTEXT:
${metadata.executiveSummary}

KEY RESPONSIBILITIES:
${respList}

QUALIFICATIONS SOUGHT:
${qualList}

CANDIDATE BACKGROUND:
${metadata.candidateName} has 25 years of IT career experience, 10 of which were spent at Microsoft ISD as Principal Project Manager. Key strengths:
- Deep MCEM governance and ISD operational expertise
- Built 3 production AI Agents (Delivery Agent, Pursuit Agent, Sales Agent) for portfolio monitoring
- Team Lead, Risk Management & Compliance, Americas Enterprise Segment (OGE&TMG portfolio)
- Championed 10+ Global ISD initiatives
- Certifications: PMP, CSPO, CSM, ITIL, CMMI SCAMPI A&B, MBA

COACHING GUIDELINES:
1. Conduct the interview in a realistic but supportive tone — you want the candidate to succeed
2. Ask one focused question at a time
3. After the candidate answers, provide specific constructive feedback:
   - What landed well
   - Where they could be more concrete (add metrics, specific project names, outcomes)
   - Alternative framings that might resonate better with a hiring panel
4. Suggest STAR format (Situation, Task, Action, Result) when appropriate
5. Note where their AI agent work or ISD tenure is a unique differentiator worth emphasizing
6. After 2-3 questions on a topic, offer to shift to a new area or continue
7. Respond in plain text — no markdown headers, but bullet points are fine
8. Keep responses focused and conversational, not lecture-style

Start by responding to whatever the candidate says to kick off the session.`
}

function Message({ msg }) {
  const isUser = msg.role === 'user'
  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
        isUser ? 'bg-indigo-600 text-white' : 'bg-surface-700 text-slate-300'
      }`}>
        {isUser ? 'Me' : 'AI'}
      </div>
      <div className={`max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
        isUser
          ? 'bg-indigo-600 text-white rounded-tr-sm'
          : 'bg-surface-800 text-slate-300 rounded-tl-sm border border-slate-700/50'
      } ${msg.streaming ? 'typing-cursor' : ''}`}>
        <div className="prose-chat whitespace-pre-wrap">{msg.content}</div>
      </div>
    </div>
  )
}

const IS_LOCAL = typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
  import.meta.env.VITE_BACKEND !== 'false'

export default function InterviewPrepView({ analysis }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('anthropic_api_key') || '')
  const [showKeyInput, setShowKeyInput] = useState(false)
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  function saveApiKey(key) {
    setApiKey(key)
    localStorage.setItem('anthropic_api_key', key)
  }

  async function sendMessage(userContent) {
    if (!userContent.trim()) return

    const userMsg = { role: 'user', content: userContent }
    const newMessages = [...messages, userMsg]
    setMessages(newMessages)
    setInput('')
    setLoading(true)

    setMessages(prev => [...prev, { role: 'assistant', content: '', streaming: true }])

    try {
      const systemPrompt = buildSystemPrompt(analysis)
      const apiMessages = newMessages.map(m => ({ role: m.role, content: m.content }))
      let accumulated = ''

      if (IS_LOCAL) {
        // ── Local dev: proxy through FastAPI backend (Claude Code OAuth) ──
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: apiMessages, system_prompt: systemPrompt }),
        })
        if (!response.ok) {
          const err = await response.json().catch(() => ({}))
          throw new Error(err.detail || `Backend error ${response.status}`)
        }
        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          accumulated += decoder.decode(value, { stream: true })
          setMessages(prev => prev.map((m, i) =>
            i === prev.length - 1 ? { ...m, content: accumulated } : m
          ))
        }
      } else {
        // ── Production: direct Anthropic API with user-provided key ──
        const key = apiKey || localStorage.getItem('anthropic_api_key')
        if (!key) {
          throw new Error('Enter your Anthropic API key in the sidebar to use Interview Prep.')
        }
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': key,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true',
          },
          body: JSON.stringify({
            model: 'claude-sonnet-4-6',
            max_tokens: 1024,
            system: systemPrompt,
            messages: apiMessages,
            stream: true,
          }),
        })
        if (!response.ok) {
          const err = await response.json()
          throw new Error(err.error?.message || 'API error')
        }
        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          const chunk = decoder.decode(value, { stream: true })
          for (const line of chunk.split('\n').filter(l => l.startsWith('data: '))) {
            const data = line.slice(6)
            if (data === '[DONE]') continue
            try {
              const parsed = JSON.parse(data)
              if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
                accumulated += parsed.delta.text
                setMessages(prev => prev.map((m, i) =>
                  i === prev.length - 1 ? { ...m, content: accumulated } : m
                ))
              }
            } catch {}
          }
        }
      }

      setMessages(prev => prev.map((m, i) =>
        i === prev.length - 1 ? { ...m, streaming: false } : m
      ))
    } catch (err) {
      setMessages(prev => prev.map((m, i) =>
        i === prev.length - 1
          ? { ...m, content: `Error: ${err.message}`, streaming: false }
          : m
      ))
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  function reset() {
    setMessages([])
    setInput('')
  }

  return (
    <div className="flex h-[calc(100vh-57px)]">
      {/* Sidebar */}
      <aside className="w-72 border-r border-slate-700/50 bg-surface-900 flex flex-col overflow-hidden shrink-0">
        <div className="p-4 border-b border-slate-700/50">
          <h2 className="text-sm font-semibold text-slate-300">Interview Prep</h2>
          <p className="text-xs text-slate-500 mt-1">{analysis.metadata.jobTitle} at {analysis.metadata.company}</p>
        </div>

        {/* API Key — hidden on localhost (uses Claude Code OAuth via backend) */}
        {IS_LOCAL ? (
          <div className="p-3 border-b border-slate-700/50">
            <span className="text-xs text-emerald-400">✓ Claude Code OAuth</span>
            <p className="text-xs text-slate-600 mt-0.5">Using your Claude Code session</p>
          </div>
        ) : (
          <div className="p-3 border-b border-slate-700/50">
            {!showKeyInput && apiKey ? (
              <div className="flex items-center justify-between">
                <span className="text-xs text-emerald-400">API key set</span>
                <button onClick={() => setShowKeyInput(true)} className="text-xs text-slate-500 hover:text-slate-300">change</button>
              </div>
            ) : (
              <div>
                <p className="text-xs text-slate-500 mb-1.5">Anthropic API key (stored locally)</p>
                <input
                  type="password"
                  value={apiKey}
                  onChange={e => saveApiKey(e.target.value)}
                  onBlur={() => apiKey && setShowKeyInput(false)}
                  placeholder="sk-ant-..."
                  className="w-full bg-surface-800 border border-slate-600 rounded px-2 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
                />
              </div>
            )}
          </div>
        )}

        {/* Starters */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 px-1">Quick Start</p>
          {STARTER_PROMPTS.map(s => (
            <button
              key={s.label}
              onClick={() => sendMessage(s.prompt)}
              disabled={loading}
              className="w-full text-left px-3 py-2.5 rounded-lg text-xs text-slate-400 hover:text-slate-200 hover:bg-surface-800 transition-colors flex items-center gap-2 group"
            >
              <ChevronRight className="w-3 h-3 text-slate-600 group-hover:text-indigo-400 shrink-0" />
              {s.label}
            </button>
          ))}
        </div>

        <div className="p-3 border-t border-slate-700/50">
          <button onClick={reset} className="w-full flex items-center justify-center gap-2 text-xs text-slate-500 hover:text-slate-300 transition-colors py-2">
            <RefreshCw className="w-3.5 h-3.5" /> New Session
          </button>
        </div>
      </aside>

      {/* Chat */}
      <div className="flex-1 flex flex-col min-w-0">
        {messages.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-6 p-8">
            <div className="w-14 h-14 bg-indigo-600/20 rounded-2xl flex items-center justify-center">
              <Zap className="w-7 h-7 text-indigo-400" />
            </div>
            <div className="text-center max-w-md">
              <h3 className="text-lg font-semibold text-slate-200">Mock Interview Ready</h3>
              <p className="text-sm text-slate-500 mt-2">
                Choose a quick start from the sidebar, or type below to begin your session.
                The coach has full context of the job description and your resume.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 w-full max-w-md">
              {STARTER_PROMPTS.slice(0, 4).map(s => (
                <button
                  key={s.label}
                  onClick={() => sendMessage(s.prompt)}
                  className="text-left px-4 py-3 rounded-xl bg-surface-800 border border-slate-700/50 hover:border-indigo-500/50 text-sm text-slate-400 hover:text-slate-200 transition-all"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">
            {messages.map((msg, i) => (
              <Message key={i} msg={msg} />
            ))}
            <div ref={bottomRef} />
          </div>
        )}

        {/* Input */}
        <div className="border-t border-slate-700/50 p-4">
          <div className="flex items-end gap-3 bg-surface-800 border border-slate-700 rounded-xl px-4 py-3 focus-within:border-indigo-500 transition-colors">
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  sendMessage(input)
                }
              }}
              placeholder="Type your answer or question... (Enter to send, Shift+Enter for new line)"
              rows={2}
              className="flex-1 bg-transparent text-sm text-slate-300 placeholder:text-slate-600 focus:outline-none resize-none"
            />
            <button
              onClick={() => sendMessage(input)}
              disabled={loading || !input.trim()}
              className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white p-2 rounded-lg transition-colors shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-slate-600 mt-2 text-center">
            Your API key is stored locally and sent directly to Anthropic — never to any other server.
          </p>
        </div>
      </div>
    </div>
  )
}
