import { createContext, useContext, useState, useCallback } from 'react'
import * as session from './lib/session.js'

// React mirror of lib/session.js so components re-render when the active model
// settings change. lib/api.js still reads session.js directly (non-React).
const SettingsCtx = createContext(null)

export function SettingsProvider({ children }) {
  const [provider, setProviderState] = useState(session.getProviderId())
  const [model, setModelState] = useState(session.getModel())
  const [hasKey, setHasKey] = useState(() => !!session.getActiveKey())

  const refreshKey = () => setHasKey(!!session.getActiveKey())

  const setProvider = useCallback(id => {
    session.setProviderId(id)
    setProviderState(id)
    setModelState(session.getModel())
    refreshKey()
  }, [])

  const setModel = useCallback(m => { session.setModel(m); setModelState(m) }, [])
  const setLocalKey = useCallback(k => { session.setLocalKey(k); refreshKey() }, [])
  const setSessionKey = useCallback(k => { session.setSessionKey(k); refreshKey() }, [])
  const clearKeys = useCallback(() => { session.clearKeys(); refreshKey() }, [])

  return (
    <SettingsCtx.Provider value={{ provider, model, hasKey, setProvider, setModel, setLocalKey, setSessionKey, clearKeys }}>
      {children}
    </SettingsCtx.Provider>
  )
}

export const useSettings = () => useContext(SettingsCtx)
