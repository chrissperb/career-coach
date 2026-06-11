// Google Gemini adapter — direct browser calls with the user's key (key in query string).
const BASE = 'https://generativelanguage.googleapis.com/v1beta/models'

async function errorFrom(res, fallback) {
  const err = await res.json().catch(() => ({}))
  return new Error(err.error?.message || fallback || `Gemini error ${res.status}`)
}

// Map our {role:'user'|'assistant'} history to Gemini's {role:'user'|'model'}.
function toContents(messages) {
  return messages.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }))
}

function partsText(data) {
  return (data.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('')
}

export default {
  id: 'gemini',
  label: 'Google Gemini',
  keyHint: 'AIza…',
  keysUrl: 'https://aistudio.google.com/app/apikey',
  models: ['gemini-2.0-flash', 'gemini-1.5-pro', 'gemini-1.5-flash'],
  defaultModel: 'gemini-2.0-flash',

  async complete({ system, prompt, maxTokens = 4096, key, model }) {
    const res = await fetch(`${BASE}/${model}:generateContent?key=${encodeURIComponent(key)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: maxTokens },
      }),
    })
    if (!res.ok) throw await errorFrom(res)
    return partsText(await res.json())
  },

  async stream({ system, messages, key, model, onChunk, maxTokens = 1024 }) {
    const res = await fetch(`${BASE}/${model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(key)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
        contents: toContents(messages),
        generationConfig: { maxOutputTokens: maxTokens },
      }),
    })
    if (!res.ok) throw await errorFrom(res)
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let acc = ''
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      for (const line of decoder.decode(value, { stream: true }).split('\n')) {
        if (!line.startsWith('data: ')) continue
        try {
          const text = partsText(JSON.parse(line.slice(6)))
          if (text) { acc += text; onChunk?.(acc) }
        } catch {}
      }
    }
    return acc
  },
}
