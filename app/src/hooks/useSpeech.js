import { useState, useRef, useEffect, useCallback } from 'react'

const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)

export const sttSupported = !!SR
export const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window

// ── Dictation (speech → text) ─────────────────────────────────────────────────
// onResult(finalChunk) fires for each finalized phrase. `interim` holds the
// in-progress transcript for live display.
export function useDictation({ onResult, lang = 'en-US' } = {}) {
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const recRef = useRef(null)
  const onResultRef = useRef(onResult)
  onResultRef.current = onResult
  const wantRef = useRef(false) // user intent — used to auto-restart on silence

  useEffect(() => {
    if (!SR) return
    const rec = new SR()
    rec.continuous = true
    rec.interimResults = true
    rec.lang = lang

    rec.onresult = e => {
      let final = ''
      let interimText = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript
        if (e.results[i].isFinal) final += t
        else interimText += t
      }
      if (final) { onResultRef.current?.(final); setInterim('') }
      else setInterim(interimText)
    }
    rec.onend = () => {
      // Chrome stops after a pause — restart while the user still wants to talk.
      if (wantRef.current) { try { rec.start() } catch {} }
      else { setListening(false); setInterim('') }
    }
    rec.onerror = ev => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        wantRef.current = false
        setListening(false)
      }
    }
    recRef.current = rec
    // abort() (not stop()) releases the mic immediately — stop() can leave the
    // browser mic indicator lit while it finishes processing.
    return () => { wantRef.current = false; try { rec.abort() } catch {} }
  }, [lang])

  const start = useCallback(() => {
    if (!recRef.current || wantRef.current) return
    wantRef.current = true
    try { recRef.current.start(); setListening(true) } catch {}
  }, [])

  const stop = useCallback(() => {
    wantRef.current = false
    // abort() releases the microphone right away; stop() can keep it held open.
    try { recRef.current?.abort() } catch {}
    try { recRef.current?.stop() } catch {}
    setListening(false)
    setInterim('')
  }, [])

  const toggle = useCallback(() => { listening ? stop() : start() }, [listening, start, stop])

  return { listening, interim, start, stop, toggle, supported: sttSupported }
}

// ── Speaker (text → speech) ────────────────────────────────────────────────────
export function useSpeaker() {
  const [speaking, setSpeaking] = useState(false)
  const voiceRef = useRef(null)
  const pollRef = useRef(null)

  useEffect(() => {
    if (!ttsSupported) return
    const pick = () => {
      const voices = window.speechSynthesis.getVoices()
      // Prefer a natural-sounding English voice.
      voiceRef.current =
        voices.find(v => /en-US/i.test(v.lang) && /(Google|Natural|Samantha|Aria|Jenny)/i.test(v.name)) ||
        voices.find(v => /en[-_]/i.test(v.lang)) ||
        voices[0] || null
    }
    pick()
    window.speechSynthesis.onvoiceschanged = pick
    return () => { window.speechSynthesis.onvoiceschanged = null }
  }, [])

  const clearPoll = () => { if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null } }

  const speak = useCallback((text, { onEnd, rate = 1, pitch = 1 } = {}) => {
    if (!ttsSupported || !text) { onEnd?.(); return }
    const synth = window.speechSynthesis
    clearPoll()
    synth.cancel()

    let done = false
    const finish = () => {
      if (done) return
      done = true
      clearPoll()
      setSpeaking(false)
      onEnd?.()
    }

    const u = new SpeechSynthesisUtterance(text)
    if (voiceRef.current) u.voice = voiceRef.current
    u.rate = rate
    u.pitch = pitch
    u.onend = finish
    u.onerror = finish
    setSpeaking(true)
    synth.speak(u)

    // Chrome frequently never fires `onend` (and silently pauses long utterances).
    // Drive completion off the engine's own state, with a length-based hard cap,
    // so the caller's onEnd ALWAYS runs and the UI never hangs in "speaking".
    const startedAt = Date.now()
    const words = text.trim().split(/\s+/).length
    const maxMs = Math.min(120000, (words / (2.2 * Math.max(0.5, rate))) * 1000 + 4000)
    let everSpoke = false
    pollRef.current = setInterval(() => {
      if (synth.paused) { try { synth.resume() } catch {} } // undo Chrome auto-pause
      if (synth.speaking) everSpoke = true
      const elapsed = Date.now() - startedAt
      const stalledAfterStart = everSpoke && !synth.speaking && !synth.pending
      const neverStarted = !everSpoke && !synth.pending && elapsed > 1500
      if (stalledAfterStart || neverStarted || elapsed > maxMs) finish()
    }, 250)
  }, [])

  const cancel = useCallback(() => {
    clearPoll()
    if (!ttsSupported) return
    window.speechSynthesis.cancel()
    setSpeaking(false)
  }, [])

  return { speak, cancel, speaking, supported: ttsSupported }
}
