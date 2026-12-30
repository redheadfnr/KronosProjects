import { useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from './supabase'

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<{ username: string; avatar_url: string | null } | null>(null)

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    setProfile(null)
    if (!supabase || !user) return
    supabase.from('profiles').select('username, avatar_url').eq('id', user.id).maybeSingle()
      .then(({ data }) => setProfile(data))
  }, [user?.id])

  const login = async () => {
    if (!supabase) return alert('Supabase ist noch nicht eingerichtet (siehe .env.example).')
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'discord', options: { redirectTo: window.location.origin } })
    if (error) alert('Anmeldung fehlgeschlagen: ' + error.message)
  }
  const logout = () => supabase?.auth.signOut()
  return { user, profile, login, logout }
}
