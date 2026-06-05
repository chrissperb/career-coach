// Provider registry. Each adapter exposes: id, label, models[], defaultModel,
// complete({system,prompt,maxTokens,key,model}) and stream({system,messages,key,model,onChunk}).
import anthropic from './anthropic.js'
import openai from './openai.js'
import gemini from './gemini.js'

export const PROVIDERS = { anthropic, openai, gemini }

// Stable display order for the picker.
export const PROVIDER_ORDER = ['anthropic', 'openai', 'gemini']

export const DEFAULT_PROVIDER = 'anthropic'

export function getProvider(id) {
  return PROVIDERS[id] || PROVIDERS[DEFAULT_PROVIDER]
}
