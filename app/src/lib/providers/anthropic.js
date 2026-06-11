// Anthropic (Claude) adapter — direct browser calls with the user's key.
const URL = 'https://api.anthropic.com/v1/messages'

function headers(key) {
  return {
    'Content-Type': 'application/json',
    'x-api-key': key,
    'anthropic-version': '2023-06-01',
    'anthropic-dangerous-direct-browser-access': 'true',
  }
}

async function errorFrom(res, fallback) {
  const err = await res.json().catch(() => ({}))
  return new Error(err.error?.message || fallback || `Anthropic error ${res.status}`)
}

export default {
  id: 'anthropic',
  label: 'Anthropic (Claude)',
  keyHint: 'sk-ant-…',
  keysUrl: 'https://console.anthropic.com/settings/keys',
  models: ['claude-sonnet-4-6', 'claude-opus-4-8', 'claude-haiku-4-5-20251001'],
  defaultModel: 'claude-sonnet-4-6',

  async complete({ system, prompt, maxTokens = 4096, key, model }) {
    const res = await fetch(URL, {
      method: 'POST',
      headers: headers(key),
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        ...(system ? { system } : {}),
        messages: [{ role: 'user', content: prompt }],
      }),
    })
    if (!res.ok) throw await errorFrom(res)
    const data = await res.json()
    return (data.content || []).map(b => b.text || '').join('')
  },

  async stream({ system, messages, key, model, onChunk, maxTokens = 1024 }) {
    const res = await fetch(URL, {
      method: 'POST',
      headers: headers(key),
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        ...(system ? { system } : {}),
        messages: messages.map(m => ({ role: m.role, content: m.content })),
        stream: true,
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
      buffer = lines.pop() ?? '' // keep the partial last line for the next read
      for (const line of lines) {
        if (!line.startsWith('data:')) continue
        const data = line.slice(line.indexOf(':') + 1).trim()
        if (!data || data === '[DONE]') continue
        try {
          const ev = JSON.parse(data)
          if (ev.type === 'content_block_delta' && ev.delta?.text) {
            acc += ev.delta.text
            onChunk?.(acc)
          }
        } catch {}
      }
    }
    return acc
  },
}
