import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from './lib/supabase.js'

const AuthCtx = createContext({
  user: null, loading: false, enabled: false,
  signInWithGoogle: () => {}, signInWithApple: () => {}, signOut: async () => {},
})

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(!!supabase)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  const signInWithGoogle = () =>
    supabase?.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.href } })

  const signInWithApple = () =>
    supabase?.auth.signInWithOAuth({ provider: 'apple', options: { redirectTo: window.location.href } })

  const signOut = async () => { await supabase?.auth.signOut() }

  return (
    <AuthCtx.Provider value={{ user, loading, enabled: !!supabase, signInWithGoogle, signInWithApple, signOut }}>
      {children}
    </AuthCtx.Provider>
  )
}

export const useAuth = () => useContext(AuthCtx)
