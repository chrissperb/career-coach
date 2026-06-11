// OpenAI (GPT) adapter — direct browser calls with the user's key.
const URL = 'https://api.openai.com/v1/chat/completions'

function headers(key) {
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` }
}

async function errorFrom(res, fallback) {
  const err = await res.json().catch(() => ({}))
  return new Error(err.error?.message || fallback || `OpenAI error ${res.status}`)
}

// Our chat history uses {role:'user'|'assistant'}; OpenAI accepts those + 'system'.
function toMessages(system, messages) {
  const out = []
  if (system) out.push({ role: 'system', content: system })
  for (const m of messages) out.push({ role: m.role, content: m.content })
  return out
}

export default {
  id: 'openai',
  label: 'OpenAI (GPT)',
  keyHint: 'sk-…',
  keysUrl: 'https://platform.openai.com/api-keys',
  models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4.1', 'gpt-4.1-mini'],
  defaultModel: 'gpt-4o',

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

  async stream({ system, messages, key, model, onChunk, maxTokens = 1024 }) {
    const res = await fetch(URL, {
      method: 'POST',
      headers: headers(key),
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        stream: true,
        messages: toMessages(system, messages),
      }),
    })
    if (!res.ok) throw await errorFrom(res)
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let acc = '', buffer = ''
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      for (const line of lines) {
        if (!line.startsWith('data:')) continue
        const data = line.slice(line.indexOf(':') + 1).trim()
        if (!data || data === '[DONE]') continue
        try {
          const delta = JSON.parse(data).choices?.[0]?.delta?.content
          if (delta) { acc += delta; onChunk?.(acc) }
        } catch {}
      }
    }
    return acc
  },
}
