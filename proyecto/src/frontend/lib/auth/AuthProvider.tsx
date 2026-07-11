"use client"

import React, { createContext, useEffect, useMemo, useState } from "react"
import type { Session, User } from "@supabase/supabase-js"
import { supabase } from "@/lib/supabase"

export interface AuthContextValue {
  user: User | null
  session: Session | null
  isLoading: boolean
  signInWithPassword(args: { email: string; password: string }): Promise<{ data: any; error: any }>
  signUp(args: { email: string; password: string }): Promise<{ data: any; error: any }>
  signInWithOtp(args: { email: string }): Promise<{ data: any; error: any }>
  signOut(): Promise<{ error: any }>
  resetPasswordForEmail(email: string): Promise<{ error: any }>
  updatePassword(password: string): Promise<{ error: any }>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      setSession(data.session ?? null)
      setUser(data.session?.user ?? null)
      setIsLoading(false)
    })

    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession ?? null)
      setUser(newSession?.user ?? null)
    })

    return () => {
      mounted = false
      data.subscription.unsubscribe()
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      isLoading,
      signInWithPassword: (args) => supabase.auth.signInWithPassword(args),
      signUp: ({ email, password }) =>
        supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        }),
      signInWithOtp: (args) => supabase.auth.signInWithOtp(args),
      signOut: () => supabase.auth.signOut(),
      resetPasswordForEmail: (email) =>
        supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        }),
      updatePassword: (password) =>
        supabase.auth.updateUser({ password }).then((r) => ({ error: r.error })),
    }),
    [user, session, isLoading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export default AuthProvider
