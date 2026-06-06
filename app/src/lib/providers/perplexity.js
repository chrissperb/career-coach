// Perplexity adapter — OpenAI-compatible Chat Completions API.
// Note: direct browser calls depend on Perplexity allowing CORS; if a request is
// blocked, the user can switch providers or use the free trial.
const URL = 'https://api.perplexity.ai/chat/completions'

function headers(key) {
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` }
}

async function errorFrom(res, fallback) {
  const err = await res.json().catch(() => ({}))
  return new Error(err.error?.message || err.detail || fallback || `Perplexity error ${res.status}`)
}

function toMessages(system, messages) {
  const out = []
  if (system) out.push({ role: 'system', content: system })
  for (const m of messages) out.push({ role: m.role, content: m.content })
  return out
}

export default {
  id: 'perplexity',
  label: 'Perplexity',
  keyHint: 'pplx-…',
  keysUrl: 'https://www.perplexity.ai/settings/api',
  models: ['sonar', 'sonar-pro', 'sonar-reasoning-pro'],
  defaultModel: 'sonar',

  async complete({ system, prompt, maxTokens = 4096, key, model }) {
    const res = await fetch(URL, {
      method: 'POST',
      headers: headers(key),
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        messages: toMessages(system, [{ role: 'user', content: prompt }]),
      }),
    })
    if (!res.ok) throw await errorFrom(res)
    const data = await res.json()
    return data.choices?.[0]?.message?.content || ''
  },

  async stream({ system, messages, key, model, onChunk }) {
    const res = await fetch(URL, {
      method: 'POST',
      headers: headers(key),
      body: JSON.stringify({
        model,
        max_tokens: 1024,
        stream: true,
        messages: toMessages(system, messages),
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
        const data = line.slice(6).trim()
        if (data === '[DONE]') continue
        try {
          const delta = JSON.parse(data).choices?.[0]?.delta?.content
          if (delta) { acc += delta; onChunk?.(acc) }
        } catch {}
      }
    }
    return acc
  },
}
