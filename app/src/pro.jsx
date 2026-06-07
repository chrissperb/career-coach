import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from './lib/supabase.js'
import { useAuth } from './auth.jsx'

// Lifetime Pro entitlement, read from pro_users (written only by payment webhooks).
const ProCtx = createContext({ isPro: false, refreshPro: async () => false })

export function ProProvider({ children }) {
  const { user } = useAuth()
  const [isPro, setIsPro] = useState(false)

  const refreshPro = useCallback(async () => {
    if (!supabase || !user) { setIsPro(false); return false }
    const { data } = await supabase.from('pro_users').select('user_id').maybeSingle()
    const pro = !!data
    setIsPro(pro)
    return pro
  }, [user])

  useEffect(() => { refreshPro() }, [refreshPro])

  return <ProCtx.Provider value={{ isPro, refreshPro }}>{children}</ProCtx.Provider>
}

export const usePro = () => useContext(ProCtx)
